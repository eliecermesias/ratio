import { createHash } from "node:crypto";
import { randomUUID } from "node:crypto";
import { prisma } from "../prisma.ts";
import { SocrataCatalogSource } from "./socrata-source.ts";
import type { CatalogSource } from "./source.ts";
import { validateCatalogSnapshot } from "./normalize.ts";
import { CatalogSyncStatus, CatalogSyncTrigger } from "../../generated/prisma/enums.ts";

const source = new SocrataCatalogSource();
const asDate = (v?: string) => v && !Number.isNaN(Date.parse(v)) ? new Date(v) : undefined;
const hashOf = (v: unknown) => createHash("sha256").update(JSON.stringify(v)).digest("hex");

async function claimLease(ownerId:string){
  const cutoff=new Date(Date.now()-6*60*60*1000);
  const lease=await prisma.catalogSyncLease.findUnique({where:{id:"catalog"}});
  if(!lease){try{await prisma.catalogSyncLease.create({data:{id:"catalog",ownerId}});return true;}catch{return false;}}
  const claimed=await prisma.catalogSyncLease.updateMany({where:{id:"catalog",acquiredAt:{lt:cutoff}},data:{ownerId,acquiredAt:new Date()}});
  return claimed.count===1;
}

export async function synchronizeCatalog(options: { trigger: CatalogSyncTrigger; requestedById?: string; periodKey?: string },catalogSource:CatalogSource=source) {
  const leaseOwner=randomUUID();
  if(!await claimLease(leaseOwner))throw new Error("Ya hay una sincronización en curso. Inténtalo nuevamente cuando termine.");
  let run;
  try{if(options.periodKey){
    const previous=await prisma.catalogSyncRun.findUnique({where:{source_periodKey:{source:catalogSource.id,periodKey:options.periodKey}}});
    if(previous&&(previous.status==="SUCCEEDED"||previous.status==="PARTIAL"||(previous.status==="RUNNING"&&previous.startedAt.getTime()>Date.now()-6*60*60*1000))){await prisma.catalogSyncLease.deleteMany({where:{id:"catalog",ownerId:leaseOwner}});return previous.id;}
    run=previous?await prisma.catalogSyncRun.update({where:{id:previous.id},data:{status:"RUNNING",startedAt:new Date(),finishedAt:null,errorMessage:null,failedCount:0,trigger:options.trigger,requestedById:options.requestedById}}):await prisma.catalogSyncRun.create({data:{source:catalogSource.id,trigger:options.trigger,requestedById:options.requestedById,periodKey:options.periodKey}});
  }else run=await prisma.catalogSyncRun.create({ data: { source: catalogSource.id, trigger: options.trigger, requestedById: options.requestedById } });
  }catch(error){await prisma.catalogSyncLease.deleteMany({where:{id:"catalog",ownerId:leaseOwner}});throw error;}
  try {
    const raw = await catalogSource.fetchSnapshot();
    const snapshot = validateCatalogSnapshot(raw);
    const baseline=await prisma.catalogSyncRun.findFirst({where:{source:catalogSource.id,status:{in:["SUCCEEDED","PARTIAL"]}},orderBy:{startedAt:"desc"},select:{institutionCount:true,programCount:true}});
    const existingInstitutions=baseline?.institutionCount??0,existingPrograms=baseline?.programCount??0;
    if((existingInstitutions>0&&snapshot.institutions.length<Math.ceil(existingInstitutions*.8))||(existingPrograms>0&&snapshot.programs.length<Math.ceil(existingPrograms*.8)))throw new TypeError("La carga recibida es demasiado pequeña frente al último catálogo válido; se conserva la versión actual.");
    const sourceHash = hashOf({ hash: snapshot.hash, version: snapshot.metadata.version });
    const counts = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(69014201)`;
      const institutions = new Map<string,string>(); let created=0, updated=0, unchanged=0;
      const pendingInstitutions=[...snapshot.institutions],orderedInstitutions= [] as typeof snapshot.institutions;
      const knownCodes=new Set<string>();while(pendingInstitutions.length){const ready=pendingInstitutions.filter(i=>!i.parentSniesCode||knownCodes.has(i.parentSniesCode));if(!ready.length)throw new Error("No fue posible ordenar la jerarquía SNIES");for(const item of ready){orderedInstitutions.push(item);knownCodes.add(item.sniesCode);pendingInstitutions.splice(pendingInstitutions.indexOf(item),1);}}
      for (const item of orderedInstitutions) {
        const parentId = item.parentSniesCode ? institutions.get(item.parentSniesCode) ?? (await tx.institution.findUnique({ where:{sniesCode:item.parentSniesCode}, select:{id:true} }))?.id : undefined;
        const row = { nit:item.nit, officialName:item.officialName, normalizedName:item.officialName.toLocaleLowerCase("es"), shortName:item.shortName, parentInstitutionId:parentId, campusType:item.campusType as "PRINCIPAL"|"SECCIONAL", sector:item.sector as "OFICIAL"|"PRIVADO"|"REGIMEN_ESPECIAL", academicCharacter:item.academicCharacter as "UNIVERSIDAD"|"INSTITUCION_UNIVERSITARIA"|"INSTITUCION_TECNOLOGICA"|"INSTITUCION_TECNICA_PROFESIONAL", legalNature:item.legalNature, officialStatus:item.officialStatus as "ACTIVE"|"INACTIVE", departmentCode:item.departmentCode, departmentName:item.departmentName, municipalityCode:item.municipalityCode, municipalityName:item.municipalityName,address:item.address,websiteUrl:item.websiteUrl,legalActType:item.legalActType,legalActNumber:item.legalActNumber,legalActDate:asDate(item.legalActDate), sourceKind:"OFFICIAL_SYNC" as const, sourceRecordId:`${catalogSource.id}:${item.sourceRecordId}`, sourceUpdatedAt:asDate(item.sourceUpdatedAt), lastSyncedAt:new Date(), sourceHash:hashOf(item) };
        const previous=await tx.institution.findUnique({where:{sniesCode:item.sniesCode}});
        const saved=previous?.sourceHash===row.sourceHash?previous:await tx.institution.upsert({where:{sniesCode:item.sniesCode},create:{sniesCode:item.sniesCode,...row},update:row}); institutions.set(item.sniesCode,saved.id);
        if(item.accreditation?.accredited){const a=item.accreditation,issuedAt=asDate(a.issuedAt)!;const expiresAt=new Date(issuedAt);expiresAt.setFullYear(expiresAt.getFullYear()+Number(a.validityYears));const accreditationHash=hashOf(a);const old=await tx.institutionalAccreditation.findUnique({where:{institutionId_resolutionNumber:{institutionId:saved.id,resolutionNumber:a.resolutionNumber!}}});if(old?.sourceHash!==accreditationHash)await tx.institutionalAccreditation.upsert({where:{institutionId_resolutionNumber:{institutionId:saved.id,resolutionNumber:a.resolutionNumber!}},create:{institutionId:saved.id,type:"INSTITUTIONAL",status:expiresAt<new Date()?"EXPIRED":"ACTIVE",resolutionNumber:a.resolutionNumber!,issuedAt,startsAt:issuedAt,expiresAt,validityYears:Number(a.validityYears),sourceKind:"OFFICIAL_SYNC",sourceRecordId:`${catalogSource.id}:${item.sourceRecordId}`,sourceHash:accreditationHash},update:{type:"INSTITUTIONAL",status:expiresAt<new Date()?"EXPIRED":"ACTIVE",issuedAt,startsAt:issuedAt,expiresAt,validityYears:Number(a.validityYears),sourceKind:"OFFICIAL_SYNC",sourceRecordId:`${catalogSource.id}:${item.sourceRecordId}`,sourceHash:accreditationHash,version:{increment:1}}});await tx.institutionalAccreditation.updateMany({where:{institutionId:saved.id,sourceKind:"OFFICIAL_SYNC",status:"ACTIVE",resolutionNumber:{not:a.resolutionNumber}},data:{status:"INACTIVE",version:{increment:1}}});}
        else await tx.institutionalAccreditation.updateMany({where:{institutionId:saved.id,sourceKind:"OFFICIAL_SYNC",status:"ACTIVE"},data:{status:"INACTIVE",version:{increment:1}}});
        if (!previous) created++; else if(previous.sourceHash===row.sourceHash) unchanged++; else updated++;
      }
      const programRows=snapshot.programs.map(p=>{
        const institutionId=institutions.get(p.institutionSniesCode)!;
        return {program:p,row:{institutionId,sniesCode:p.sniesCode,uniqueRegistration:p.uniqueRegistration,officialName:p.officialName,normalizedName:p.officialName.toLocaleLowerCase("es"),officialStatus:p.officialStatus as "ACTIVE"|"INACTIVE",academicLevel:p.academicLevel,educationLevel:p.educationLevel,modality:p.modality,menRecognition:p.menRecognition,cineBroadField:p.cineBroadField,cineNarrowField:p.cineNarrowField,cineDetailedField:p.cineDetailedField,sourceKind:"OFFICIAL_SYNC" as const,sourceRecordId:`${catalogSource.id}:${p.sourceRecordId}`,sourceUpdatedAt:asDate(p.sourceUpdatedAt),lastSyncedAt:new Date(),sourceHash:hashOf(p)}};
      });
      const institutionIds=[...new Set(programRows.map(item=>item.row.institutionId))];
      const previousPrograms=await tx.academicProgramCatalogEntry.findMany({where:{institutionId:{in:institutionIds},sourceKind:"OFFICIAL_SYNC"},select:{id:true,institutionId:true,sniesCode:true,sourceHash:true}});
      const previousByKey=new Map(previousPrograms.map(item=>[`${item.institutionId}:${item.sniesCode}`,item]));
      const createPrograms=programRows.filter(item=>!previousByKey.has(`${item.row.institutionId}:${item.row.sniesCode}`));
      const updatePrograms=programRows.filter(item=>{const previous=previousByKey.get(`${item.row.institutionId}:${item.row.sniesCode}`);return previous&&previous.sourceHash!==item.row.sourceHash;});
      const unchangedPrograms=programRows.length-createPrograms.length-updatePrograms.length;
      created+=createPrograms.length;updated+=updatePrograms.length;unchanged+=unchangedPrograms;
      for(let offset=0;offset<createPrograms.length;offset+=500){await tx.academicProgramCatalogEntry.createMany({data:createPrograms.slice(offset,offset+500).map(item=>item.row),skipDuplicates:true});}
      for(const item of updatePrograms){const previous=previousByKey.get(`${item.row.institutionId}:${item.row.sniesCode}`)!;await tx.academicProgramCatalogEntry.update({where:{id:previous.id},data:item.row});}
      const savedPrograms=await tx.academicProgramCatalogEntry.findMany({where:{institutionId:{in:institutionIds},sourceKind:"OFFICIAL_SYNC"},select:{id:true,institutionId:true,sniesCode:true}});
      const savedByKey=new Map(savedPrograms.map(item=>[`${item.institutionId}:${item.sniesCode}`,item.id]));
      const refreshedKeys=new Set([...createPrograms,...updatePrograms].map(item=>`${item.row.institutionId}:${item.row.sniesCode}`));
      const refreshedIds=[...refreshedKeys].map(key=>savedByKey.get(key)).filter((id):id is string=>Boolean(id));
      if(refreshedIds.length)await tx.programOfferingLocation.deleteMany({where:{programId:{in:refreshedIds}}});
      const offeringRows=programRows.filter(item=>refreshedKeys.has(`${item.row.institutionId}:${item.row.sniesCode}`)).flatMap(item=>{const programId=savedByKey.get(`${item.row.institutionId}:${item.row.sniesCode}`);return programId?item.program.offerings.map(o=>({programId,departmentCode:o.departmentCode,departmentName:o.departmentName,municipalityCode:o.municipalityCode,municipalityName:o.municipalityName})):[];});
      for(let offset=0;offset<offeringRows.length;offset+=1000){await tx.programOfferingLocation.createMany({data:offeringRows.slice(offset,offset+1000)});}
      const waitingRequests=await tx.catalogMissingProgramRequest.findMany({where:{institutionId:{in:institutionIds},status:{in:["PENDING","IN_REVIEW"]}},include:{createdBy:{select:{email:true}}}});
      const resolvedRequests=[] as Array<{id:string;institutionId:string;programId:string;sniesCode:string;officialName:string;email:string|null}>;
      for(const request of waitingRequests){const matches=programRows.find(item=>item.row.institutionId===request.institutionId&&(request.sniesCode?item.program.sniesCode===request.sniesCode:item.program.officialName.toLocaleLowerCase("es")===request.programName.toLocaleLowerCase("es")));if(!matches)continue;const programId=savedByKey.get(`${matches.row.institutionId}:${matches.row.sniesCode}`);if(programId)resolvedRequests.push({id:request.id,institutionId:request.institutionId,programId,sniesCode:matches.program.sniesCode,officialName:matches.program.officialName,email:request.createdBy.email});}
      const resolvedAt=new Date();
      for(const request of resolvedRequests){await tx.catalogMissingProgramRequest.update({where:{id:request.id},data:{status:"RESOLVED",resolvedProgramId:request.programId,resolvedAt,resolutionNote:"El programa fue conciliado automáticamente con el registro oficial de SNIES."}});}
      const reconciledOutbox=resolvedRequests.filter(request=>request.email).map(request=>({topic:"missing-program.reconciled",recipient:request.email!,payload:{subject:"Programa disponible en el catálogo oficial",text:`El programa ${request.officialName} ya está disponible y se asoció a tu solicitud.`}}));
      if(reconciledOutbox.length)await tx.outboxEvent.createMany({data:reconciledOutbox});
      if(resolvedRequests.length)await tx.auditEvent.createMany({data:resolvedRequests.map(request=>({actorId:options.requestedById,institutionId:request.institutionId,action:"MISSING_PROGRAM_RECONCILED",resourceType:"CatalogMissingProgramRequest",resourceId:request.id,result:"SUCCESS",changes:{programId:request.programId,sniesCode:request.sniesCode}}))});
      const sourcePrefix=`${catalogSource.id}:`;
      if(snapshot.metadata.warnings?.length)await tx.catalogSyncIssue.createMany({data:snapshot.metadata.warnings.map(warning=>({syncRunId:run.id,resourceType:warning.resourceType,externalKey:warning.externalKey,code:warning.code,message:warning.message}))});
      const knownInstitutions=await tx.institution.findMany({where:{officialStatus:"ACTIVE",sourceKind:"OFFICIAL_SYNC",sourceRecordId:{startsWith:sourcePrefix},sniesCode:{notIn:snapshot.institutions.map(i=>i.sniesCode)}},select:{sniesCode:true}});
      const knownPrograms=await tx.academicProgramCatalogEntry.findMany({where:{officialStatus:"ACTIVE",sourceKind:"OFFICIAL_SYNC",sourceRecordId:{startsWith:sourcePrefix}},select:{id:true,sniesCode:true,institution:{select:{sniesCode:true}}}});
      const sourceProgramKeys=new Set(snapshot.programs.map(p=>`${p.institutionSniesCode}:${p.sniesCode}`));
      const absentPrograms=knownPrograms.filter(p=>!sourceProgramKeys.has(`${p.institution.sniesCode}:${p.sniesCode}`));
      if(knownInstitutions.length||absentPrograms.length)await tx.catalogSyncIssue.createMany({data:[...knownInstitutions.map(i=>({syncRunId:run.id,resourceType:"Institution",externalKey:i.sniesCode,code:"SOURCE_RECORD_ABSENT",message:"Registro activo ausente de la fuente; requiere revisión antes de inactivar."})),...absentPrograms.map(p=>({syncRunId:run.id,resourceType:"Program",externalKey:p.sniesCode,code:"SOURCE_RECORD_ABSENT",message:"Programa activo ausente de la fuente; requiere revisión antes de inactivar."}))]});
      await tx.auditEvent.create({data:{actorId:options.requestedById,action:"CATALOG_SYNC_APPLIED",resourceType:"CatalogSyncRun",resourceId:run.id,result:"SUCCESS",changes:{sourceHash,version:snapshot.metadata.version,created,updated,unchanged}}});
      return {created,updated,unchanged};
    }, { maxWait: 10_000, timeout: 120_000 });
    const issueCount=await prisma.catalogSyncIssue.count({where:{syncRunId:run.id,status:"OPEN"}});
    await prisma.catalogSyncRun.update({where:{id:run.id},data:{status:issueCount?CatalogSyncStatus.PARTIAL:CatalogSyncStatus.SUCCEEDED,sourceHash,sourceVersion:snapshot.metadata.version,createdCount:counts.created,updatedCount:counts.updated,unchangedCount:counts.unchanged,inactiveCount:0,inconsistentCount:issueCount,institutionCount:snapshot.institutions.length,programCount:snapshot.programs.length,finishedAt:new Date()}});
    return run.id;
  } catch(error) {
    const message=error instanceof Error?error.message:"Fallo desconocido de sincronización";
    await prisma.$transaction(async tx=>{ await tx.catalogSyncRun.update({where:{id:run.id},data:{status:CatalogSyncStatus.FAILED,errorMessage:message,failedCount:1,finishedAt:new Date()}}); await tx.catalogSyncIssue.create({data:{syncRunId:run.id,resourceType:"CATALOG",code:"SYNC_FAILED",message}}); await tx.auditEvent.create({data:{actorId:options.requestedById,action:"CATALOG_SYNC_FAILED",resourceType:"CatalogSyncRun",resourceId:run.id,result:"ERROR",changes:{message}}}); });
    throw error;
  } finally {
    await prisma.catalogSyncLease.deleteMany({where:{id:"catalog",ownerId:leaseOwner}});
  }
}
