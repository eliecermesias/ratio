import { createHash } from "node:crypto";
import { randomUUID } from "node:crypto";
import { prisma } from "../prisma.ts";
import { SocrataCatalogSource } from "./socrata-source.ts";
import type { CatalogSource } from "./source.ts";
import { validateCatalogSnapshot } from "./normalize.ts";
import { CatalogSyncStatus, CatalogSyncTrigger } from "../../generated/prisma/enums.ts";
import { collectOfficialDomainEvidence } from "../identity/institution-domains.ts";
import { persistInstitutionDomainEvidence } from "../identity/domain-evidence-repository.ts";
import type { Prisma } from "../../generated/prisma/client.ts";

const source = new SocrataCatalogSource();
const asDate = (v?: string) => v && !Number.isNaN(Date.parse(v)) ? new Date(v) : undefined;
const hashOf = (v: unknown) => createHash("sha256").update(JSON.stringify(v)).digest("hex");

async function claimLease(ownerId:string){
  const cutoff=new Date(Date.now()-5*60*1000);
  const lease=await prisma.catalogSyncLease.findUnique({where:{id:1}});
  if(!lease){try{await prisma.catalogSyncLease.create({data:{id:1,ownerId}});return true;}catch{return false;}}
  const claimed=await prisma.catalogSyncLease.updateMany({where:{id:1,heartbeatAt:{lt:cutoff}},data:{ownerId,acquiredAt:new Date(),heartbeatAt:new Date()}});
  return claimed.count===1;
}

async function updateSyncProgress(runId: number, ownerId: string, progress: { stage: "DOWNLOADING" | "VALIDATING" | "DOMAIN_DISCOVERY" | "COMPARING" | "APPLYING" | "COMPLETED" | "FAILED"; percent: number; total?: number; processed?: number; safeMessage?: string }) {
  const now = new Date();
  await prisma.$transaction([
    prisma.catalogSyncRun.update({where:{id:runId},data:{status:CatalogSyncStatus.RUNNING,stage:progress.stage,progressPercent:progress.percent,totalItems:progress.total,processedItems:progress.processed,heartbeatAt:now,safeMessage:progress.safeMessage}}),
    prisma.catalogSyncLease.updateMany({where:{id:1,ownerId},data:{heartbeatAt:now}}),
  ]);
}

async function updateDownloadProgress(runId: number, ownerId: string, event: { rowsProcessed: number; totalRows: number | null; isInitial: boolean }) {
  const now = new Date();
  const totalDelta = event.isInitial && event.totalRows !== null ? event.totalRows : 0;
  await prisma.$executeRaw`
    UPDATE "catalog_sync_runs"
    SET "status" = 'RUNNING', "stage" = 'DOWNLOADING',
        "processed_items" = "processed_items" + ${event.rowsProcessed},
        "total_items" = "total_items" + ${totalDelta},
        "progress_percent" = GREATEST("progress_percent", CASE
          WHEN ("total_items" + ${totalDelta}) > 0 THEN LEAST(45, 5 + FLOOR(40.0 * ("processed_items" + ${event.rowsProcessed}) / ("total_items" + ${totalDelta})))
          ELSE 5 END),
        "heartbeat_at" = ${now}
    WHERE "Id" = ${runId}
  `;
  await prisma.catalogSyncLease.updateMany({ where: { id: 1, ownerId }, data: { heartbeatAt: now } });
}

export async function enqueueCatalogSynchronization(options: { trigger: CatalogSyncTrigger; requestedById?: number; periodKey?: string }, catalogSource: CatalogSource = source) {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(69014202)`;
    const cutoff = new Date(Date.now() - 5 * 60 * 1000);
    if (options.periodKey) {
      const previous = await tx.catalogSyncRun.findUnique({ where: { source_periodKey: { source: catalogSource.id, periodKey: options.periodKey } } });
      if (previous && (previous.status === CatalogSyncStatus.SUCCEEDED || previous.status === CatalogSyncStatus.PARTIAL || previous.status === CatalogSyncStatus.QUEUED)) return { runId: previous.id, reused: true };
      if (previous?.status === CatalogSyncStatus.RUNNING && previous.heartbeatAt >= cutoff) return { runId: previous.id, reused: true };
      if (previous) {
        const run = await tx.catalogSyncRun.update({ where: { id: previous.id }, data: { status: CatalogSyncStatus.QUEUED, stage: "QUEUED", progressPercent: 0, processedItems: 0, totalItems: 0, heartbeatAt: new Date(), safeMessage: "En espera de un worker de sincronización.", finishedAt: null, failedCount: 0 } });
        return { runId: run.id, reused: false };
      }
    } else {
      const active = await tx.catalogSyncRun.findFirst({ where: { source: catalogSource.id, trigger: CatalogSyncTrigger.MANUAL, OR: [{ status: CatalogSyncStatus.QUEUED }, { status: CatalogSyncStatus.RUNNING, heartbeatAt: { gte: cutoff } }] }, orderBy: { startedAt: "desc" } });
      if (active) return { runId: active.id, reused: true };
    }
    const run = await tx.catalogSyncRun.create({ data: { source: catalogSource.id, trigger: options.trigger, requestedById: options.requestedById, periodKey: options.periodKey, status: CatalogSyncStatus.QUEUED, stage: "QUEUED", safeMessage: "En espera de un worker de sincronización." } });
    return { runId: run.id, reused: false };
  });
}

export async function processNextQueuedCatalogSynchronization(catalogSource: CatalogSource = source) {
  const staleBefore = new Date(Date.now() - 5 * 60 * 1000);
  const run = await prisma.catalogSyncRun.findFirst({
    where: { source: catalogSource.id, OR: [{ status: CatalogSyncStatus.QUEUED }, { status: CatalogSyncStatus.RUNNING, heartbeatAt: { lt: staleBefore } }] },
    orderBy: [{ startedAt: "asc" }, { id: "asc" }],
  });
  if (!run) return null;
  try {
    await synchronizeCatalog({ trigger: run.trigger, requestedById: run.requestedById ?? undefined, periodKey: run.periodKey ?? undefined, runId: run.id }, catalogSource);
  } catch {
    // The run persists a safe failure state; workers should continue with the next queued job.
  }
  return run.id;
}

export async function synchronizeCatalog(options: { trigger: CatalogSyncTrigger; requestedById?: number; periodKey?: string; runId?: number },catalogSource:CatalogSource=source) {
  const leaseOwner=randomUUID();
  if(!await claimLease(leaseOwner))throw new Error("Ya hay una sincronización en curso. Inténtalo nuevamente cuando termine.");
  let run;
  try{if(options.runId){
    run=await prisma.catalogSyncRun.findUniqueOrThrow({where:{id:options.runId}});
    if(run.status!==CatalogSyncStatus.QUEUED&&!(run.status===CatalogSyncStatus.RUNNING&&run.heartbeatAt.getTime()<Date.now()-5*60*1000))throw new Error("La ejecución ya no está disponible para este worker.");
    run=await prisma.catalogSyncRun.update({where:{id:run.id},data:{status:CatalogSyncStatus.RUNNING,stage:"QUEUED",progressPercent:0,processedItems:0,totalItems:0,heartbeatAt:new Date(),safeMessage:"El worker está preparando la sincronización.",startedAt:new Date(),finishedAt:null,errorMessage:null,failedCount:0}});
  }else if(options.periodKey){
    const previous=await prisma.catalogSyncRun.findUnique({where:{source_periodKey:{source:catalogSource.id,periodKey:options.periodKey}}});
    if(previous&&(previous.status==="SUCCEEDED"||previous.status==="PARTIAL"||(previous.status==="RUNNING"&&previous.heartbeatAt.getTime()>Date.now()-5*60*1000)||previous.status===CatalogSyncStatus.QUEUED)){await prisma.catalogSyncLease.deleteMany({where:{id:1,ownerId:leaseOwner}});return previous.id;}
    run=previous?await prisma.catalogSyncRun.update({where:{id:previous.id},data:{status:CatalogSyncStatus.RUNNING,stage:"QUEUED",progressPercent:0,processedItems:0,totalItems:0,heartbeatAt:new Date(),safeMessage:null,startedAt:new Date(),finishedAt:null,errorMessage:null,failedCount:0,trigger:options.trigger,requestedById:options.requestedById}}):await prisma.catalogSyncRun.create({data:{source:catalogSource.id,trigger:options.trigger,requestedById:options.requestedById,periodKey:options.periodKey,status:CatalogSyncStatus.RUNNING}});
  }else run=await prisma.catalogSyncRun.create({ data: { source: catalogSource.id, trigger: options.trigger, requestedById: options.requestedById, status: CatalogSyncStatus.RUNNING } });
  }catch(error){await prisma.catalogSyncLease.deleteMany({where:{id:1,ownerId:leaseOwner}});throw error;}
  const heartbeatTimer=setInterval(()=>{
    const now=new Date();
    void prisma.$transaction([
      prisma.catalogSyncRun.updateMany({where:{id:run.id,status:CatalogSyncStatus.RUNNING},data:{heartbeatAt:now}}),
      prisma.catalogSyncLease.updateMany({where:{id:1,ownerId:leaseOwner},data:{heartbeatAt:now}}),
    ]).catch(()=>undefined);
  },60_000);
  heartbeatTimer.unref();
  let failureStage = "DOWNLOADING";
  try {
    await updateSyncProgress(run.id,leaseOwner,{stage:"DOWNLOADING",percent:5,processed:0,total:0});
    const onProgress = (event: { datasetId: string; rowsProcessed: number; totalRows: number | null; isInitial: boolean }) => updateDownloadProgress(run.id, leaseOwner, event);
    let raw = await catalogSource.fetchSnapshot({ onProgress });
    if (catalogSource.fetchSupplementaryInstitutionalContacts) {
      try {
        const institutionalContactEmails = await catalogSource.fetchSupplementaryInstitutionalContacts(raw.institutions, { onProgress });
        raw = { ...raw, institutionalContactEmails };
      } catch {
        raw = { ...raw, metadata: { ...raw.metadata, warnings: [...(raw.metadata.warnings ?? []), { resourceType: "InstitutionDomainEvidence", code: "SUPPLEMENTARY_CONTACT_SOURCE_UNAVAILABLE", message: "No fue posible consultar la fuente complementaria de correos institucionales; se continúa con el catálogo principal." }] } };
      }
    }
    let snapshot = validateCatalogSnapshot(raw);
    const totalItems=snapshot.institutions.length+snapshot.programs.length;
    failureStage = "VALIDATING";
    await updateSyncProgress(run.id,leaseOwner,{stage:"VALIDATING",percent:50,total:totalItems,processed:totalItems});
    failureStage = "DOMAIN_DISCOVERY";
    await updateSyncProgress(run.id,leaseOwner,{stage:"DOMAIN_DISCOVERY",percent:60,total:totalItems,processed:totalItems});
    const baseline=await prisma.catalogSyncRun.findFirst({where:{source:catalogSource.id,status:{in:["SUCCEEDED","PARTIAL"]}},orderBy:{startedAt:"desc"},select:{institutionCount:true,programCount:true}});
    const existingInstitutions=baseline?.institutionCount??0,existingPrograms=baseline?.programCount??0;
    if((existingInstitutions>0&&snapshot.institutions.length<Math.ceil(existingInstitutions*.8))||(existingPrograms>0&&snapshot.programs.length<Math.ceil(existingPrograms*.8)))throw new TypeError("La carga recibida es demasiado pequeña frente al último catálogo válido; se conserva la versión actual.");
    const sourceHash = hashOf({ hash: snapshot.hash, version: snapshot.metadata.version });
    const stageRows: Array<{ resourceType: "INSTITUTION" | "PROGRAM" | "CONTACT_EMAIL"; externalKey: string; payload: Prisma.InputJsonValue }> = [
      ...snapshot.institutions.map((item) => ({ resourceType: "INSTITUTION" as const, externalKey: item.sniesCode, payload: item as unknown as Prisma.InputJsonValue })),
      ...snapshot.programs.map((item) => ({ resourceType: "PROGRAM" as const, externalKey: `${item.institutionSniesCode}:${item.sniesCode}`, payload: item as unknown as Prisma.InputJsonValue })),
      ...(snapshot.institutionalContactEmails ?? []).map((item) => ({ resourceType: "CONTACT_EMAIL" as const, externalKey: `${item.institutionSniesCode}:${item.sourceId}:${item.email}`, payload: item as unknown as Prisma.InputJsonValue })),
    ];
    failureStage = "COMPARING";
    await updateSyncProgress(run.id,leaseOwner,{stage:"COMPARING",percent:62,total:stageRows.length,processed:0});
    await prisma.catalogSyncStagedRow.deleteMany({ where: { syncRunId: run.id } });
    for (let offset = 0; offset < stageRows.length; offset += 500) {
      const batch = stageRows.slice(offset, offset + 500);
      await prisma.catalogSyncStagedRow.createMany({ data: batch.map((row) => ({ syncRunId: run.id, ...row })) });
      const processed = offset + batch.length;
      await updateSyncProgress(run.id, leaseOwner, { stage: "COMPARING", percent: 62 + Math.floor(10 * processed / Math.max(1, stageRows.length)), total: stageRows.length, processed });
    }
    const staged = await prisma.catalogSyncStagedRow.findMany({ where: { syncRunId: run.id }, orderBy: [{ resourceType: "asc" }, { externalKey: "asc" }] });
    const payloads = (resourceType: "INSTITUTION" | "PROGRAM" | "CONTACT_EMAIL") => staged.filter((row) => row.resourceType === resourceType).map((row) => row.payload as unknown);
    if (staged.length !== stageRows.length) throw new Error("El staging de catálogo está incompleto.");
    snapshot = {
      ...snapshot,
      institutions: payloads("INSTITUTION") as typeof snapshot.institutions,
      programs: payloads("PROGRAM") as typeof snapshot.programs,
      institutionalContactEmails: payloads("CONTACT_EMAIL") as typeof snapshot.institutionalContactEmails,
    };
    failureStage = "APPLYING";
    await updateSyncProgress(run.id,leaseOwner,{stage:"APPLYING",percent:80,total:totalItems,processed:0});
    const counts = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(69014201)`;
      const institutions = new Map<string,number>(); let created=0, updated=0, unchanged=0;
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
      const domainEvidence = collectOfficialDomainEvidence({
        institutions: snapshot.institutions.flatMap((item) => {
          const id = institutions.get(item.sniesCode);
          return id ? [{ id, sniesCode: item.sniesCode, websiteUrl: item.websiteUrl }] : [];
        }),
        contactEmails: snapshot.institutionalContactEmails,
        sourceId: snapshot.metadata.source,
        sourceVersion: snapshot.metadata.version,
      });
      const sourceIds = catalogSource.domainEvidenceSourceIds;
      const contactSourceAvailable = !snapshot.metadata.warnings?.some((warning) => warning.code === "SUPPLEMENTARY_CONTACT_SOURCE_UNAVAILABLE");
      const evidenceResult = await persistInstitutionDomainEvidence(tx, domainEvidence, {
        reconcileSourceIds: sourceIds ? [sourceIds.website, ...(contactSourceAvailable && sourceIds.contactEmails ? [sourceIds.contactEmails] : [])] : [],
      });
      if (evidenceResult.divergedBindings.length) await tx.catalogSyncIssue.createMany({ data: evidenceResult.divergedBindings.map((binding) => ({
        syncRunId: run.id, resourceType: "InstitutionDomainBinding", externalKey: binding.domain,
        code: "DOMAIN_EVIDENCE_DIVERGED", message: "La evidencia oficial del dominio cambió o dejó de estar disponible; el binding se conserva y requiere revisión del superadministrador.",
        payload: { institutionId: binding.institutionId },
      })) });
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
      const refreshedIds=[...refreshedKeys].map(key=>savedByKey.get(key)).filter((id):id is number=>Boolean(id));
      if(refreshedIds.length)await tx.programOfferingLocation.deleteMany({where:{programId:{in:refreshedIds}}});
      const offeringRows=programRows.filter(item=>refreshedKeys.has(`${item.row.institutionId}:${item.row.sniesCode}`)).flatMap(item=>{const programId=savedByKey.get(`${item.row.institutionId}:${item.row.sniesCode}`);return programId?item.program.offerings.map(o=>({programId,departmentCode:o.departmentCode,departmentName:o.departmentName,municipalityCode:o.municipalityCode,municipalityName:o.municipalityName})):[];});
      for(let offset=0;offset<offeringRows.length;offset+=1000){await tx.programOfferingLocation.createMany({data:offeringRows.slice(offset,offset+1000)});}
      const waitingRequests=await tx.catalogMissingProgramRequest.findMany({where:{institutionId:{in:institutionIds},status:{in:["PENDING","IN_REVIEW"]}},include:{createdBy:{select:{email:true}}}});
      const resolvedRequests=[] as Array<{id:number;institutionId:number;programId:number;sniesCode:string;officialName:string;email:string|null}>;
      for(const request of waitingRequests){const matches=programRows.find(item=>item.row.institutionId===request.institutionId&&(request.sniesCode?item.program.sniesCode===request.sniesCode:item.program.officialName.toLocaleLowerCase("es")===request.programName.toLocaleLowerCase("es")));if(!matches)continue;const programId=savedByKey.get(`${matches.row.institutionId}:${matches.row.sniesCode}`);if(programId)resolvedRequests.push({id:request.id,institutionId:request.institutionId,programId,sniesCode:matches.program.sniesCode,officialName:matches.program.officialName,email:request.createdBy.email});}
      const resolvedAt=new Date();
      for(const request of resolvedRequests){await tx.catalogMissingProgramRequest.update({where:{id:request.id},data:{status:"RESOLVED",resolvedProgramId:request.programId,resolvedAt,resolutionNote:"El programa fue conciliado automáticamente con el registro oficial de SNIES."}});}
      const reconciledOutbox=resolvedRequests.filter(request=>request.email).map(request=>({topic:"missing-program.reconciled",recipient:request.email!,payload:{subject:"Programa disponible en el catálogo oficial",text:`El programa ${request.officialName} ya está disponible y se asoció a tu solicitud.`}}));
      if(reconciledOutbox.length)await tx.outboxEvent.createMany({data:reconciledOutbox});
      if(resolvedRequests.length)await tx.auditEvent.createMany({data:resolvedRequests.map(request=>({actorId:options.requestedById,institutionId:request.institutionId,action:"MISSING_PROGRAM_RECONCILED",resourceType:"CatalogMissingProgramRequest",resourceId:String(request.id),result:"SUCCESS",changes:{programId:request.programId,sniesCode:request.sniesCode}}))});
      const sourcePrefix=`${catalogSource.id}:`;
      if(snapshot.metadata.warnings?.length)await tx.catalogSyncIssue.createMany({data:snapshot.metadata.warnings.map(warning=>({syncRunId:run.id,resourceType:warning.resourceType,externalKey:warning.externalKey,code:warning.code,message:warning.message}))});
      const knownInstitutions=await tx.institution.findMany({where:{officialStatus:"ACTIVE",sourceKind:"OFFICIAL_SYNC",sourceRecordId:{startsWith:sourcePrefix},sniesCode:{notIn:snapshot.institutions.map(i=>i.sniesCode)}},select:{sniesCode:true}});
      const knownPrograms=await tx.academicProgramCatalogEntry.findMany({where:{officialStatus:"ACTIVE",sourceKind:"OFFICIAL_SYNC",sourceRecordId:{startsWith:sourcePrefix}},select:{id:true,sniesCode:true,institution:{select:{sniesCode:true}}}});
      const sourceProgramKeys=new Set(snapshot.programs.map(p=>`${p.institutionSniesCode}:${p.sniesCode}`));
      const absentPrograms=knownPrograms.filter(p=>!sourceProgramKeys.has(`${p.institution.sniesCode}:${p.sniesCode}`));
      if(knownInstitutions.length||absentPrograms.length)await tx.catalogSyncIssue.createMany({data:[...knownInstitutions.map(i=>({syncRunId:run.id,resourceType:"Institution",externalKey:i.sniesCode,code:"SOURCE_RECORD_ABSENT",message:"Registro activo ausente de la fuente; requiere revisión antes de inactivar."})),...absentPrograms.map(p=>({syncRunId:run.id,resourceType:"Program",externalKey:p.sniesCode,code:"SOURCE_RECORD_ABSENT",message:"Programa activo ausente de la fuente; requiere revisión antes de inactivar."}))]});
      await tx.auditEvent.create({data:{actorId:options.requestedById,action:"CATALOG_SYNC_APPLIED",resourceType:"CatalogSyncRun",resourceId:String(run.id),result:"SUCCESS",changes:{sourceHash,version:snapshot.metadata.version,created,updated,unchanged}}});
      return {created,updated,unchanged};
    }, { maxWait: 10_000, timeout: 120_000 });
    const issueCount=await prisma.catalogSyncIssue.count({where:{syncRunId:run.id,status:"OPEN"}});
    await prisma.catalogSyncRun.update({where:{id:run.id},data:{status:issueCount?CatalogSyncStatus.PARTIAL:CatalogSyncStatus.SUCCEEDED,stage:"COMPLETED",progressPercent:100,processedItems:totalItems,totalItems,heartbeatAt:new Date(),safeMessage:issueCount?"Sincronización completada con elementos que requieren revisión.":"Sincronización completada.",sourceHash,sourceVersion:snapshot.metadata.version,createdCount:counts.created,updatedCount:counts.updated,unchangedCount:counts.unchanged,inactiveCount:0,inconsistentCount:issueCount,institutionCount:snapshot.institutions.length,programCount:snapshot.programs.length,finishedAt:new Date()}});
    return run.id;
  } catch(error) {
    console.error("Catalog synchronization failed", { runId: run.id, stage: failureStage, error });
    const safeMessage="No fue posible completar la sincronización. El catálogo anterior se conserva; revisa el registro operativo.";
    await prisma.$transaction(async tx=>{ await tx.catalogSyncRun.update({where:{id:run.id},data:{status:CatalogSyncStatus.FAILED,stage:"FAILED",safeMessage,heartbeatAt:new Date(),errorMessage:safeMessage,failedCount:1,finishedAt:new Date()}}); await tx.catalogSyncIssue.create({data:{syncRunId:run.id,resourceType:"CATALOG",code:"SYNC_FAILED",message:safeMessage}}); await tx.auditEvent.create({data:{actorId:options.requestedById,action:"CATALOG_SYNC_FAILED",resourceType:"CatalogSyncRun",resourceId:String(run.id),result:"ERROR",changes:{message:safeMessage}}}); });
    throw error;
  } finally {
    clearInterval(heartbeatTimer);
    await prisma.catalogSyncLease.deleteMany({where:{id:1,ownerId:leaseOwner}});
  }
}
