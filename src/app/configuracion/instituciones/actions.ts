"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser as requireAuthenticatedUser } from "@/lib/catalog/access";
import { deliverOutboxBatch } from "@/lib/catalog/outbox";
import { validateProgramSelection } from "@/lib/catalog/selection-policy";
import type { Prisma } from "@/generated/prisma/client";
import { deleteAcademicData, hasAcademicData } from "@/lib/catalog/academic-data-presence";
import { shouldArchiveAffiliation } from "@/lib/catalog/affiliation-archive-policy";
import { programsToRestoreAfterInstitutionReactivation } from "@/lib/catalog/affiliation-reactivation";

const value=(form:FormData,key:string)=>String(form.get(key)??"").trim();

async function requireUser(){
 const userId=await requireAuthenticatedUser();
 const user=await prisma.user.findUnique({where:{id:userId},select:{accountMode:true}});
 if(user?.accountMode==="CORPORATE"){
  await prisma.auditEvent.create({data:{actorId:userId,action:"ACCESS_DENIED",resourceType:"UserInstitution",resourceId:"corporate-account",result:"DENIED"}});
  throw new Error("La cuenta corporativa solo puede gestionar la IES asignada desde Configuración > Instituciones.");
 }
 return userId;
}

type Transaction = Prisma.TransactionClient;

async function activateDocenteProfileOnAffiliation(tx: Transaction, userId: number, institutionId: number) {
 const existingTeaching=await tx.userSecurityProfileAssignment.findFirst({where:{userId,institutionId,status:"ACTIVE",profile:{type:"INSTITUTIONAL",status:"ACTIVE",responsibilities:{some:{responsibility:{code:"DOCENTE"}}}}},select:{id:true}});
 if(existingTeaching)return;
 const [existingAdministrative,existingDirectAdministrative]=await Promise.all([
  tx.userSecurityProfileAssignment.findFirst({where:{userId,institutionId,status:"ACTIVE",profile:{type:"INSTITUTIONAL",status:"ACTIVE",responsibilities:{some:{responsibility:{code:{not:"DOCENTE"}}}}}},select:{id:true}}),
  tx.responsibilityAssignment.findFirst({where:{userId,institutionId,status:"ACTIVE",responsibility:{isActive:true,code:{not:"DOCENTE"}}},select:{id:true}}),
 ]);
 if(existingAdministrative||existingDirectAdministrative)return;
 const docenteProfile=await tx.securityProfile.findFirst({where:{code:"DOCENTE",type:"INSTITUTIONAL",status:"ACTIVE",OR:[{institutionId:null},{institutionId}]},orderBy:{institutionId:"asc"},select:{id:true}});
 if(!docenteProfile)return;
 const assignment=await tx.userSecurityProfileAssignment.create({data:{userId,profileId:docenteProfile.id,institutionId,scopeType:"INSTITUTION",scopeId:null,startsAt:new Date(),assignedById:userId},select:{id:true}});
 await tx.auditEvent.create({data:{actorId:userId,institutionId,action:"DOCENTE_PROFILE_ACTIVATED_BY_AFFILIATION",resourceType:"UserSecurityProfileAssignment",resourceId:String(assignment.id),result:"SUCCESS",changes:{userId,profileId:docenteProfile.id,scopeType:"INSTITUTION",readOnly:true}}});
}

async function deactivateMembership(tx:Transaction,userId:number,membership:{id:number;institutionId:number}){
 const links=await tx.userProgram.findMany({where:{userInstitutionId:membership.id},select:{programId:true,isArchived:true}});
 const previouslyArchivedPrograms=new Set(links.filter(link=>link.isArchived).map(link=>link.programId));
 const programData=new Map<number,boolean>();
 for(const link of links)programData.set(link.programId,await hasAcademicData(tx,{userId,institutionId:membership.institutionId,programId:link.programId}));
 const institutionHasData=await hasAcademicData(tx,{userId,institutionId:membership.institutionId});
 const archive=shouldArchiveAffiliation(institutionHasData,programData.values());
 const now=new Date();
 await tx.userInstitution.update({where:{id:membership.id},data:{isActive:false,isArchived:archive,endsAt:now}});
 for(const [programId,hasData] of programData)await tx.userProgram.update({where:{userInstitutionId_programId:{userInstitutionId:membership.id,programId}},data:{isActive:false,isArchived:hasData||previouslyArchivedPrograms.has(programId),disabledByInstitution:true,endsAt:now}});
 return {archived:archive,programIds:links.map(link=>link.programId)};
}

async function updateContextAfterRemoval(tx:Transaction,userId:number,removedInstitutionId:number,replacementInstitutionId:number){
 const context=await tx.userActiveContext.findUnique({where:{userId}});
 if(context?.activeInstitutionId!==removedInstitutionId)return;
 const remaining=await tx.userInstitution.findMany({where:{userId,isActive:true,institutionId:{not:removedInstitutionId},programs:{some:{isActive:true,program:{isEnabled:true,officialStatus:"ACTIVE"}}}},select:{institutionId:true}});
 if(!remaining.length){await tx.userActiveContext.deleteMany({where:{userId}});return;}
 if(!remaining.some(item=>item.institutionId===replacementInstitutionId))throw new Error("Selecciona una de tus otras instituciones con programas activos como nuevo contexto.");
 await tx.userActiveContext.update({where:{userId},data:{activeInstitutionId:replacementInstitutionId}});
}

export async function selectAffiliations(form:FormData){
 const userId=await requireUser();
 const visibleIds=[...new Set(form.getAll("catalogInstitutionId").map(value=>Number(value)))];
 const institutionIds=[...new Set(form.getAll("institutionId").map(value=>Number(value)))];
 const programIds=[...new Set(form.getAll("programId").map(value=>Number(value)))];
 if(!visibleIds.length)throw new Error("No hay instituciones visibles para guardar.");
 if(institutionIds.some(id=>!visibleIds.includes(id)))throw new Error("La selección institucional no coincide con el catálogo visible.");
 const candidates=programIds.length?await prisma.academicProgramCatalogEntry.findMany({where:{id:{in:programIds}},select:{id:true,institutionId:true,isEnabled:true,officialStatus:true}}):[];
 if(candidates.length!==programIds.length)throw new Error("La selección incluye programas inexistentes.");
 const programs=validateProgramSelection(institutionIds,candidates.filter(program=>institutionIds.includes(program.institutionId)).map(program=>program.id),candidates.filter(program=>institutionIds.includes(program.institutionId)));
 const changes={archivedInstitutions:[] as number[],withdrawnInstitutions:[] as number[],archivedPrograms:[] as number[],withdrawnPrograms:[] as number[]};
 await prisma.$transaction(async tx=>{
  const removed=await tx.userInstitution.findMany({where:{userId,isActive:true,institutionId:{in:visibleIds,notIn:institutionIds}},select:{id:true,institutionId:true}});
  const removedResults=[];
  for(const membership of removed){const result=await deactivateMembership(tx,userId,membership);removedResults.push({...membership,...result});(result.archived?changes.archivedInstitutions:changes.withdrawnInstitutions).push(membership.institutionId);(result.archived?changes.archivedPrograms:changes.withdrawnPrograms).push(...result.programIds);await tx.auditEvent.create({data:{actorId:userId,action:result.archived?"AFFILIATION_ARCHIVED":"AFFILIATION_WITHDRAWN",resourceType:"UserInstitution",resourceId:String(membership.id),result:"SUCCESS",institutionId:membership.institutionId,changes:{archived:result.archived,programIds:result.programIds}}});}
  for(const institutionId of institutionIds){
   const institution=await tx.institution.findFirst({where:{id:institutionId,isEnabled:true,officialStatus:"ACTIVE"}});if(!institution)throw new Error("Institución no disponible.");
   const archived=await tx.userInstitution.findUnique({where:{userId_institutionId:{userId,institutionId}},select:{isArchived:true,isActive:true}});if(archived&&!archived.isActive)throw new Error("Esta institución está desactivada. Reactívala desde la lista de instituciones y programas desactivados.");
   const membership=await tx.userInstitution.upsert({where:{userId_institutionId:{userId,institutionId}},create:{userId,institutionId},update:{isActive:true,endsAt:null}});
   await activateDocenteProfileOnAffiliation(tx,userId,institutionId);
   const selected=programs.filter(p=>p.institutionId===institutionId).map(p=>p.id);
   for(const programId of selected){
    const periodCount=Number(value(form, `periodCount_${programId}`));
    const currentConfiguration=await tx.programCurricularConfiguration.findUnique({where:{programId},select:{periodCount:true,periodLabel:true,periodDurationWeeks:true,documentLabel:true}});
    if(!currentConfiguration&&(!Number.isInteger(periodCount)||periodCount<1||periodCount>20))throw new Error("Cada programa nuevo debe indicar la cantidad de semestres o periodos curriculares.");
    if(periodCount>=1&&periodCount<=20)await tx.programCurricularConfiguration.upsert({where:{programId},create:{programId,institutionId,periodCount,periodLabel:"Semestre",documentLabel:"Microcurrículo"},update:{periodCount}});
   }
   const deselected=await tx.userProgram.findMany({where:{userInstitutionId:membership.id,isActive:true,...(selected.length?{programId:{notIn:selected}}:{})},select:{programId:true}});
   for(const link of deselected){const hasData=await hasAcademicData(tx,{userId,institutionId,programId:link.programId});await tx.userProgram.update({where:{userInstitutionId_programId:{userInstitutionId:membership.id,programId:link.programId}},data:{isActive:false,isArchived:hasData,disabledByInstitution:false,endsAt:new Date()}});(hasData?changes.archivedPrograms:changes.withdrawnPrograms).push(link.programId);}
   for(const programId of selected){const archivedProgram=await tx.userProgram.findUnique({where:{userInstitutionId_programId:{userInstitutionId:membership.id,programId}},select:{isArchived:true,isActive:true}});if(archivedProgram&&!archivedProgram.isActive)throw new Error("Este programa está desactivado. Reactívalo desde la lista de programas desactivados.");await tx.userProgram.upsert({where:{userInstitutionId_programId:{userInstitutionId:membership.id,programId}},create:{userInstitutionId:membership.id,programId},update:{isActive:true,isArchived:false,disabledByInstitution:false,endsAt:null}});}
  }
  for(const membership of removedResults)await updateContextAfterRemoval(tx,userId,membership.institutionId,Number(value(form,"replacementInstitutionId")));
  const current=await tx.userActiveContext.findUnique({where:{userId}});
  if(!current&&institutionIds[0]){const withPrograms=await tx.userInstitution.findFirst({where:{userId,institutionId:institutionIds[0],isActive:true,programs:{some:{isActive:true,program:{isEnabled:true,officialStatus:"ACTIVE"}}}}});if(withPrograms)await tx.userActiveContext.create({data:{userId,activeInstitutionId:institutionIds[0]}});}
  await tx.auditEvent.create({data:{actorId:userId,action:"AFFILIATIONS_UPDATED",resourceType:"UserInstitution",resourceId:String(userId),result:"SUCCESS",changes:{institutionIds,programIds}}});
 });
 revalidatePath("/configuracion/instituciones");revalidatePath("/configuracion/programas");revalidatePath("/dashboard");revalidatePath("/curricia");revalidatePath("/seguridad");return changes;
}

export async function setActiveInstitution(form:FormData){const userId=await requireUser();const institutionId=Number(value(form,"institutionId"));const previous=await prisma.userActiveContext.findUnique({where:{userId},select:{activeInstitutionId:true}});const membership=await prisma.userInstitution.findFirst({where:{userId,institutionId,isActive:true,institution:{isEnabled:true,officialStatus:"ACTIVE"}}});if(!membership)throw new Error("No tienes un vínculo activo con esta institución.");await prisma.userActiveContext.upsert({where:{userId},create:{userId,activeInstitutionId:institutionId},update:{activeInstitutionId:institutionId}});await prisma.auditEvent.create({data:{actorId:userId,action:"ACTIVE_INSTITUTION_CHANGED",resourceType:"Institution",resourceId:String(institutionId),result:"SUCCESS",institutionId,changes:{previousInstitutionId:previous?.activeInstitutionId??null,newInstitutionId:institutionId,derivedContextInvalidated:true}}});revalidatePath("/configuracion/instituciones");revalidatePath("/curricia","layout");}

export async function withdrawAffiliation(form:FormData){const userId=await requireUser();const institutionId=Number(value(form,"institutionId")),replacementInstitutionId=Number(value(form,"replacementInstitutionId"));const result=await prisma.$transaction(async tx=>{const membership=await tx.userInstitution.findUnique({where:{userId_institutionId:{userId,institutionId}},select:{id:true,institutionId:true,isActive:true}});if(!membership?.isActive)throw new Error("No tienes un vínculo activo con esta institución.");const withdrawn=await deactivateMembership(tx,userId,membership);await updateContextAfterRemoval(tx,userId,institutionId,replacementInstitutionId);await tx.auditEvent.create({data:{actorId:userId,action:withdrawn.archived?"AFFILIATION_ARCHIVED":"AFFILIATION_WITHDRAWN",resourceType:"UserInstitution",resourceId:String(membership.id),result:"SUCCESS",institutionId,changes:{archived:withdrawn.archived,programIds:withdrawn.programIds}}});return withdrawn;});revalidatePath("/configuracion/instituciones");return {archived:result.archived};}

export async function withdrawAffiliations(form:FormData){
 const userId=await requireUser(),institutionIds=[...new Set(form.getAll("institutionId").map(value=>Number(value)))],replacementInstitutionId=Number(value(form,"replacementInstitutionId"));
 if(!institutionIds.length)throw new Error("Selecciona al menos una institución.");
 const result=await prisma.$transaction(async tx=>{
  const memberships=await tx.userInstitution.findMany({where:{userId,institutionId:{in:institutionIds},isActive:true},select:{id:true,institutionId:true}});
  if(memberships.length!==institutionIds.length)throw new Error("Una o más instituciones ya no están activas en tu catálogo.");
  const context=await tx.userActiveContext.findUnique({where:{userId}});
  const withdrawn=[];
  for(const membership of memberships){const result=await deactivateMembership(tx,userId,membership);withdrawn.push({...membership,...result});await tx.auditEvent.create({data:{actorId:userId,action:result.archived?"AFFILIATION_ARCHIVED":"AFFILIATION_WITHDRAWN",resourceType:"UserInstitution",resourceId:String(membership.id),result:"SUCCESS",institutionId:membership.institutionId,changes:{archived:result.archived,programIds:result.programIds,bulk:true}}});}
  if(context&&institutionIds.includes(context.activeInstitutionId))await updateContextAfterRemoval(tx,userId,context.activeInstitutionId,replacementInstitutionId);
  return {count:withdrawn.length,programCount:withdrawn.reduce((total,item)=>total+item.programIds.length,0)};
 });
 revalidatePath("/configuracion/instituciones");return result;
}

export async function reactivateAffiliation(form:FormData){const userId=await requireUser();const institutionId=Number(value(form,"institutionId"));const result=await prisma.$transaction(async tx=>{const membership=await tx.userInstitution.findUnique({where:{userId_institutionId:{userId,institutionId}},select:{id:true,isActive:true}});if(!membership||membership.isActive)throw new Error("No hay una institución desactivada para reactivar.");const institution=await tx.institution.findFirst({where:{id:institutionId,isEnabled:true,officialStatus:"ACTIVE"},select:{id:true}});if(!institution)throw new Error("La institución ya no está disponible en el catálogo.");await tx.userInstitution.update({where:{id:membership.id},data:{isActive:true,isArchived:false,endsAt:null}});await activateDocenteProfileOnAffiliation(tx,userId,institutionId);const associations=await tx.userProgram.findMany({where:{userInstitutionId:membership.id,disabledByInstitution:true,program:{isEnabled:true,officialStatus:"ACTIVE"}},select:{programId:true,isActive:true,disabledByInstitution:true}});const restoredProgramIds=programsToRestoreAfterInstitutionReactivation(associations);if(restoredProgramIds.length)await tx.userProgram.updateMany({where:{userInstitutionId:membership.id,programId:{in:restoredProgramIds}},data:{isActive:true,isArchived:false,disabledByInstitution:false,endsAt:null}});const current=await tx.userActiveContext.findUnique({where:{userId}});if(!current&&restoredProgramIds.length)await tx.userActiveContext.create({data:{userId,activeInstitutionId:institutionId}});await tx.auditEvent.create({data:{actorId:userId,action:"AFFILIATION_REACTIVATED",resourceType:"UserInstitution",resourceId:String(membership.id),result:"SUCCESS",institutionId,changes:{programIds:restoredProgramIds}}});return restoredProgramIds.length;});revalidatePath("/configuracion/instituciones");revalidatePath("/dashboard");revalidatePath("/curricia");revalidatePath("/seguridad");return {restoredPrograms:result};}

export async function reactivateProgram(form:FormData){const userId=await requireUser();const institutionId=Number(value(form,"institutionId")),programId=Number(value(form,"programId"));await prisma.$transaction(async tx=>{const membership=await tx.userInstitution.findUnique({where:{userId_institutionId:{userId,institutionId}},select:{id:true,userId:true,isActive:true}});if(!membership?.isActive||membership.userId!==userId)throw new Error("Reactiva primero la institución asociada a este programa.");const link=await tx.userProgram.findUnique({where:{userInstitutionId_programId:{userInstitutionId:membership.id,programId}},include:{program:true}});if(!link||link.isActive||link.disabledByInstitution||!link.program.isEnabled||link.program.officialStatus!=="ACTIVE")throw new Error("No hay un programa desactivado disponible para reactivar.");await tx.userProgram.update({where:{userInstitutionId_programId:{userInstitutionId:membership.id,programId}},data:{isActive:true,isArchived:false,disabledByInstitution:false,endsAt:null}});const context=await tx.userActiveContext.findUnique({where:{userId}});if(!context)await tx.userActiveContext.create({data:{userId,activeInstitutionId:institutionId}});await tx.auditEvent.create({data:{actorId:userId,action:"PROGRAM_AFFILIATION_REACTIVATED",resourceType:"UserProgram",resourceId:String(programId),result:"SUCCESS",institutionId,changes:{programId}}});});revalidatePath("/configuracion/instituciones");}

export async function permanentlyDeleteAffiliation(form:FormData){
 const userId=await requireUser(),institutionId=Number(value(form,"institutionId")),replacementInstitutionId=Number(value(form,"replacementInstitutionId"));
 await prisma.$transaction(async tx=>{
  const membership=await tx.userInstitution.findUnique({where:{userId_institutionId:{userId,institutionId}},select:{id:true,institutionId:true,isActive:true,programs:{select:{programId:true}}}});
  if(!membership)throw new Error("No tienes una asociación personal con esta institución.");
  if(membership.isActive)await deactivateMembership(tx,userId,membership);
  await updateContextAfterRemoval(tx,userId,institutionId,replacementInstitutionId);
  const deletedAcademicRecords=await deleteAcademicData(tx,{userId,institutionId});
  await tx.userInstitution.delete({where:{id:membership.id}});
  await tx.auditEvent.create({data:{actorId:userId,action:"AFFILIATION_PERMANENTLY_DELETED",resourceType:"UserInstitution",resourceId:String(membership.id),result:"SUCCESS",institutionId,changes:{deletedAcademicRecords,programIds:membership.programs.map(program=>program.programId),catalogMasterPreserved:true}}});
 });
 revalidatePath("/configuracion/instituciones");
}

export async function permanentlyDeleteAffiliations(form:FormData){
 const userId=await requireUser(),institutionIds=[...new Set(form.getAll("institutionId").map(value=>Number(value)))],replacementInstitutionId=Number(value(form,"replacementInstitutionId"));
 if(!institutionIds.length)throw new Error("Selecciona al menos una institución.");
 await prisma.$transaction(async tx=>{
  const memberships=await tx.userInstitution.findMany({where:{userId,institutionId:{in:institutionIds}},select:{id:true,institutionId:true,isActive:true,programs:{select:{programId:true}}}});
  if(memberships.length!==institutionIds.length)throw new Error("Una o más instituciones ya no pertenecen a tu catálogo.");
  const context=await tx.userActiveContext.findUnique({where:{userId}});
  for(const membership of memberships)if(membership.isActive)await deactivateMembership(tx,userId,membership);
  if(context&&institutionIds.includes(context.activeInstitutionId))await updateContextAfterRemoval(tx,userId,context.activeInstitutionId,replacementInstitutionId);
  for(const membership of memberships){const deletedAcademicRecords=await deleteAcademicData(tx,{userId,institutionId:membership.institutionId});await tx.auditEvent.create({data:{actorId:userId,action:"AFFILIATION_PERMANENTLY_DELETED",resourceType:"UserInstitution",resourceId:String(membership.id),result:"SUCCESS",institutionId:membership.institutionId,changes:{deletedAcademicRecords,programIds:membership.programs.map(program=>program.programId),catalogMasterPreserved:true,bulk:true}}});}
  await tx.userInstitution.deleteMany({where:{userId,institutionId:{in:institutionIds}}});
 });
 revalidatePath("/configuracion/instituciones");return {count:institutionIds.length};
}

export async function permanentlyDeleteProgramAffiliation(form:FormData){const userId=await requireUser();const institutionId=Number(value(form,"institutionId")),programId=Number(value(form,"programId"));await prisma.$transaction(async tx=>{const membership=await tx.userInstitution.findUnique({where:{userId_institutionId:{userId,institutionId}},select:{id:true,isActive:true}});if(!membership?.isActive)throw new Error("La institución debe estar activa para eliminar un programa por separado.");const link=await tx.userProgram.findUnique({where:{userInstitutionId_programId:{userInstitutionId:membership.id,programId}},include:{program:true}});if(!link||link.isActive||link.disabledByInstitution)throw new Error("Desactiva el programa por separado antes de eliminarlo.");const deletedAcademicRecords=await deleteAcademicData(tx,{userId,institutionId,programId});await tx.userProgram.delete({where:{userInstitutionId_programId:{userInstitutionId:membership.id,programId}}});await tx.auditEvent.create({data:{actorId:userId,action:"PROGRAM_AFFILIATION_PERMANENTLY_DELETED",resourceType:"UserProgram",resourceId:String(programId),result:"SUCCESS",institutionId,changes:{deletedAcademicRecords,catalogMasterPreserved:true}}});});revalidatePath("/configuracion/instituciones");}

export async function requestMissingProgram(form:FormData){const userId=await requireUser();const institutionId=Number(value(form,"institutionId")),programName=value(form,"programName"),sniesCode=value(form,"sniesCode"),location=value(form,"location"),comment=value(form,"comment");if(!institutionId||programName.length<3||programName.length>160||comment.length>2000)throw new Error("Revisa el nombre y los datos de la solicitud.");const membership=await prisma.userInstitution.findFirst({where:{userId,institutionId,isActive:true}});if(!membership)throw new Error("Debes tener vínculo con la institución.");const institution=await prisma.institution.findUnique({where:{id:institutionId},select:{officialName:true}});const admin=await prisma.userGlobalRole.findFirst({where:{role:{permissions:{some:{permission:{code:"catalog.requests.manage"}}}}},include:{user:{select:{email:true}}}});const recipient=admin?.user.email??process.env.SUPERADMIN_NOTIFICATION_EMAIL;if(!recipient)throw new Error("No hay correo de superadministración configurado.");await prisma.$transaction(async tx=>{const r=await tx.catalogMissingProgramRequest.create({data:{createdById:userId,institutionId,programName,sniesCode:sniesCode||null,location:location||null,comment:comment||null}});await tx.outboxEvent.create({data:{topic:"missing-program.created",recipient,payload:{subject:"Nueva solicitud de programa faltante",text:`Se reportó ${programName} para revisión en ${institution?.officialName??"una institución"}.`}}});await tx.auditEvent.create({data:{actorId:userId,institutionId,action:"MISSING_PROGRAM_REQUESTED",resourceType:"CatalogMissingProgramRequest",resourceId:String(r.id),result:"SUCCESS"}});});revalidatePath("/configuracion/instituciones");try{await deliverOutboxBatch();}catch{} }

export async function reactivateAffiliations(form:FormData){const userId=await requireUser(),institutionIds=[...new Set(form.getAll("institutionId").map(value=>Number(value)))];if(!institutionIds.length)throw new Error("Selecciona al menos una institución.");const result=await prisma.$transaction(async tx=>{const memberships=await tx.userInstitution.findMany({where:{userId,institutionId:{in:institutionIds},isActive:false,institution:{isEnabled:true,officialStatus:"ACTIVE"}},select:{id:true,institutionId:true}});if(memberships.length!==institutionIds.length)throw new Error("Una o más instituciones no están disponibles para reactivar.");let programCount=0,contextInstitutionId:number|null=null;for(const membership of memberships){await tx.userInstitution.update({where:{id:membership.id},data:{isActive:true,isArchived:false,endsAt:null}});await activateDocenteProfileOnAffiliation(tx,userId,membership.institutionId);const associations=await tx.userProgram.findMany({where:{userInstitutionId:membership.id,disabledByInstitution:true,program:{isEnabled:true,officialStatus:"ACTIVE"}},select:{programId:true,isActive:true,disabledByInstitution:true}});const restoredProgramIds=programsToRestoreAfterInstitutionReactivation(associations);programCount+=restoredProgramIds.length;if(restoredProgramIds.length){contextInstitutionId??=membership.institutionId;await tx.userProgram.updateMany({where:{userInstitutionId:membership.id,programId:{in:restoredProgramIds}},data:{isActive:true,isArchived:false,disabledByInstitution:false,endsAt:null}});}await tx.auditEvent.create({data:{actorId:userId,action:"AFFILIATION_REACTIVATED",resourceType:"UserInstitution",resourceId:String(membership.id),result:"SUCCESS",institutionId:membership.institutionId,changes:{programIds:restoredProgramIds,bulk:true}}});}const context=await tx.userActiveContext.findUnique({where:{userId}});if(!context&&contextInstitutionId)await tx.userActiveContext.create({data:{userId,activeInstitutionId:contextInstitutionId}});return {count:memberships.length,programCount};});revalidatePath("/configuracion/instituciones");revalidatePath("/dashboard");revalidatePath("/curricia");revalidatePath("/seguridad");return result;}

export async function reactivatePrograms(form:FormData){const userId=await requireUser(),programIds=[...new Set(form.getAll("programId").map(value=>Number(value)))];if(!programIds.length)throw new Error("Selecciona al menos un programa.");const result=await prisma.$transaction(async tx=>{const links=await tx.userProgram.findMany({where:{programId:{in:programIds},isActive:false,disabledByInstitution:false,userInstitution:{userId,isActive:true},program:{isEnabled:true,officialStatus:"ACTIVE"}},include:{userInstitution:{select:{institutionId:true}}}});if(links.length!==programIds.length)throw new Error("Uno o más programas no están disponibles para reactivar.");await tx.userProgram.updateMany({where:{programId:{in:programIds},userInstitution:{userId,isActive:true}},data:{isActive:true,isArchived:false,disabledByInstitution:false,endsAt:null}});for(const link of links)await tx.auditEvent.create({data:{actorId:userId,action:"PROGRAM_AFFILIATION_REACTIVATED",resourceType:"UserProgram",resourceId:String(link.programId),result:"SUCCESS",institutionId:link.userInstitution.institutionId,changes:{programId:link.programId,bulk:true}}});const context=await tx.userActiveContext.findUnique({where:{userId}});if(!context)await tx.userActiveContext.create({data:{userId,activeInstitutionId:links[0].userInstitution.institutionId}});return links.length;});revalidatePath("/configuracion/instituciones");return {count:result};}

export async function permanentlyDeleteProgramAffiliations(form:FormData){const userId=await requireUser(),programIds=[...new Set(form.getAll("programId").map(value=>Number(value)))];if(!programIds.length)throw new Error("Selecciona al menos un programa.");await prisma.$transaction(async tx=>{const links=await tx.userProgram.findMany({where:{programId:{in:programIds},isActive:false,disabledByInstitution:false,userInstitution:{userId,isActive:true}},include:{userInstitution:{select:{institutionId:true}}}});if(links.length!==programIds.length)throw new Error("Uno o más programas no se pueden eliminar por separado.");for(const link of links){const deletedAcademicRecords=await deleteAcademicData(tx,{userId,institutionId:link.userInstitution.institutionId,programId:link.programId});await tx.auditEvent.create({data:{actorId:userId,action:"PROGRAM_AFFILIATION_PERMANENTLY_DELETED",resourceType:"UserProgram",resourceId:String(link.programId),result:"SUCCESS",institutionId:link.userInstitution.institutionId,changes:{deletedAcademicRecords,catalogMasterPreserved:true,bulk:true}}});}await tx.userProgram.deleteMany({where:{programId:{in:programIds},userInstitution:{userId,isActive:true}}});});revalidatePath("/configuracion/instituciones");return {count:programIds.length};}
