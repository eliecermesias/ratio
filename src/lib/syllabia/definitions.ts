import type { Prisma } from "../../generated/prisma/client.ts";
import { prisma } from "../prisma.ts";
import { getCurriciaContext } from "../curricia/context.ts";
import { authorizeInstitutionalAction } from "../institutional-authorization.ts";
import { toSyllabiaCourseDefinitionContract } from "./contract.ts";
import { assertSyllabiaMutationAllowed } from "./access.ts";

export type SyllabiaDefinitionStatus = "DRAFT" | "IN_REVIEW" | "APPROVED" | "PUBLISHED";

export const syllabiaDefinitionTransitions: Record<SyllabiaDefinitionStatus, SyllabiaDefinitionStatus[]> = {
  DRAFT: ["IN_REVIEW"],
  IN_REVIEW: ["DRAFT", "APPROVED"],
  APPROVED: ["PUBLISHED"],
  PUBLISHED: [],
};

export function canTransitionSyllabiaDefinition(from: SyllabiaDefinitionStatus, to: SyllabiaDefinitionStatus) {
  return syllabiaDefinitionTransitions[from]?.includes(to) ?? false;
}

export function permissionForSyllabiaTransition(from: SyllabiaDefinitionStatus, to: SyllabiaDefinitionStatus) {
  if (from === "DRAFT" && to === "IN_REVIEW") return "curricular.edit" as const;
  if (from === "IN_REVIEW" && (to === "DRAFT" || to === "APPROVED")) return "curricular.review" as const;
  if (from === "APPROVED" && to === "PUBLISHED") return "curricular.publish" as const;
  return null;
}

export type CreateSyllabiaDefinitionInput = {
  userId: number;
  programId: number;
  courseId: number;
  content?: unknown;
  entryProfile?: unknown;
  exitProfile?: unknown;
  masteryCriteria?: unknown;
};

const forbiddenSyllabiaFields = new Set([
  "academicperiod", "curriculummap", "competency", "competencies", "learningoutcome", "learningoutcomes", "ra",
  "group", "groups", "teacher", "teachers", "session", "sessions", "schedule", "schedules", "room", "rooms", "grade", "grades", "qualification", "qualifications",
]);

export function assertSyllabiaOwnContent(value: unknown): void {
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) {
    for (const item of value) assertSyllabiaOwnContent(item);
    return;
  }
  for (const [key, child] of Object.entries(value)) {
    const normalizedKey = key.replace(/[^a-zA-Z]/g, "").toLowerCase();
    const hasMeaningfulValue = child !== null
      && child !== undefined
      && !(typeof child === "string" && child.trim() === "")
      && !(Array.isArray(child) && child.length === 0)
      && !(typeof child === "object" && !Array.isArray(child) && Object.keys(child).length === 0);
    if (forbiddenSyllabiaFields.has(normalizedKey) && hasMeaningfulValue) throw new Error("SyllabIA no gestiona mallas, resultados fuente, períodos, grupos, sesiones ni calificaciones.");
    assertSyllabiaOwnContent(child);
  }
}

/** Las relaciones del curso son editables, pero el contenido fuente siempre llega por referencia. */
export function assertNoCurricularSourceMutation(value: unknown): void {
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) {
    for (const item of value) assertNoCurricularSourceMutation(item);
    return;
  }
  for (const [key, child] of Object.entries(value)) {
    const normalizedKey = key.replace(/[^a-zA-Z]/g, "").toLowerCase();
    if (["curricularreferences", "competencies", "learningoutcomes", "outcomes", "frameworkcriteria", "abet"].includes(normalizedKey) && child !== null && child !== undefined && !(Array.isArray(child) && child.length === 0)) {
      throw new Error("SyllabIA no puede modificar el código, texto, origen o versión de una referencia curricular fuente.");
    }
    assertNoCurricularSourceMutation(child);
  }
}

function asJson(value: unknown): Prisma.InputJsonValue {
  return (value ?? {}) as Prisma.InputJsonValue;
}

export function sourceFingerprint(context: Awaited<ReturnType<typeof getCurriciaContext>>) {
  const document = context.map.documents[0];
  return JSON.stringify({
    mapId: context.map.id,
    mapVersion: context.map.version,
    mapStatus: context.map.status,
    documentId: document.id,
    documentVersion: document.version,
    documentStatus: document.status,
    documentUpdatedAt: document.updatedAt,
    references: document.references.map(({ reference }) => [reference.id, reference.updatedAt]),
  });
}

export function isSyllabiaSourceOutdated(definition: { sourceMapId: number; sourceMapVersion: number; sourceDocumentId: number; sourceDocumentVersion: number; sourceFingerprint: string }, context: Awaited<ReturnType<typeof getCurriciaContext>>) {
  const document = context.map.documents[0];
  return definition.sourceMapId !== context.map.id
    || definition.sourceMapVersion !== context.map.version
    || definition.sourceDocumentId !== document.id
    || definition.sourceDocumentVersion !== document.version
    || definition.sourceFingerprint !== sourceFingerprint(context);
}

export function curricularReferenceIdsFromContent(content: unknown) {
  if (!content || typeof content !== "object" || Array.isArray(content)) return [];
  const record = content as Record<string, unknown>;
  const items = [...(Array.isArray(record.activities) ? record.activities : []), ...(Array.isArray(record.evidences) ? record.evidences : []), ...(Array.isArray(record.evaluation) ? record.evaluation : [])];
  const ids = new Set<number>();
  if (Array.isArray(record.outcomeRelations)) for (const relation of record.outcomeRelations) {
    if (relation && typeof relation === "object" && !Array.isArray(relation)) {
      const referenceId = Number((relation as Record<string, unknown>).referenceId);
      if (Number.isInteger(referenceId) && referenceId > 0) ids.add(referenceId);
    }
  }
  if (Array.isArray(record.competencyRaRelations)) for (const relation of record.competencyRaRelations) {
    if (relation && typeof relation === "object" && !Array.isArray(relation)) {
      const item = relation as Record<string, unknown>;
      for (const key of ["competencyId", "outcomeId"]) {
        const referenceId = Number(item[key]);
        if (Number.isInteger(referenceId) && referenceId > 0) ids.add(referenceId);
      }
    }
  }
  for (const item of items) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const referenceIds = (item as Record<string, unknown>).referenceIds;
    if (!Array.isArray(referenceIds)) continue;
    for (const id of referenceIds) if (Number.isInteger(id) && id > 0) ids.add(id);
  }
  return [...ids];
}

function assertEvaluationTotal(content: unknown) {
  if (!content || typeof content !== "object" || Array.isArray(content)) return;
  const evaluation = (content as Record<string, unknown>).evaluation;
  if (!Array.isArray(evaluation) || evaluation.length === 0) return;
  const weightsByCut = new Map<string, number>();
  evaluation.forEach((item, index) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return;
    const record = item as Record<string, unknown>;
    const cut = String(record.cut ?? record.cutNumber ?? `row-${index}`);
    const rawWeight = record.cutWeight ?? record.weight;
    const weight = Number(String(rawWeight ?? "").trim().replace(/%/g, "").replace(",", "."));
    if (!Number.isFinite(weight)) return;
    if (record.cutWeight !== undefined && record.cutWeight !== null && String(record.cutWeight).trim() !== "") {
      weightsByCut.set(cut, weight);
    } else {
      weightsByCut.set(cut, (weightsByCut.get(cut) ?? 0) + weight);
    }
  });
  const weights = [...weightsByCut.values()];
  if (weights.length === 0 || weights.every((weight) => weight === 0)) return;
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  if (Math.abs(total - 100) > 0.01) throw new Error(`Los criterios de evaluación deben sumar 100%. Actualmente suman ${total}%.`);
}

function assertPublicationReadiness(content: unknown) {
  if (!content || typeof content !== "object" || Array.isArray(content)) throw new Error("Completa el contenido del syllabus antes de publicarlo.");
  const record = content as Record<string, unknown>;
  if (!Array.isArray(record.evaluation) || record.evaluation.length === 0) throw new Error("Agrega al menos un criterio de evaluación antes de publicar.");
  if (!Array.isArray(record.bibliography) || record.bibliography.length === 0) throw new Error("Agrega al menos una referencia bibliográfica antes de publicar.");
  assertEvaluationTotal(content);
}

function assertAllowedCurricularReferences(content: unknown, allowed: Set<number>) {
  const invalid = curricularReferenceIdsFromContent(content).filter((id) => !allowed.has(id));
  if (invalid.length) throw new Error("El syllabus contiene una referencia curricular que no pertenece al catálogo autorizado del programa.");
}

async function allowedCurricularReferenceIds(institutionId: number, programId: number, sourceReferenceIds: Iterable<number>) {
  const programReferences = await prisma.curricularReference.findMany({
    where: { institutionId, programId, isActive: true, status: { not: "RETIRED" } },
    select: { id: true },
  });
  return new Set([...sourceReferenceIds, ...programReferences.map((reference) => reference.id)]);
}

export async function updateSyllabiaLearningContent(userId: number, definitionId: number, content: Prisma.InputJsonValue) {
  await assertSyllabiaMutationAllowed(userId);
  assertSyllabiaOwnContent(content);
  const definition = await prisma.syllabiaCourseDefinition.findUnique({ where: { id: definitionId }, include: { references: { select: { referenceId: true } } } });
  if (!definition) throw new Error("La definición de SyllabIA no está disponible.");
  if (definition.status === "PUBLISHED") throw new Error("Una definición publicada no se edita; crea una nueva versión.");
  await authorizeInstitutionalAction(userId, "curricular.edit", { institutionId: definition.institutionId, programId: definition.programId, courseId: definition.courseId });
  try { assertNoCurricularSourceMutation(content); } catch (error) {
    await prisma.auditEvent.create({ data: { actorId: userId, institutionId: definition.institutionId, action: "SYLLABIA_SOURCE_MUTATION_REJECTED", resourceType: "SyllabiaCourseDefinition", resourceId: String(definitionId), result: "DENIED", changes: { reason: "campos fuente curriculares no editables" } } });
    throw error;
  }
  const allowed = await allowedCurricularReferenceIds(definition.institutionId, definition.programId, definition.references.map((item) => item.referenceId));
  const invalid = curricularReferenceIdsFromContent(content).filter((id) => !allowed.has(id));
  if (invalid.length) throw new Error("La relación curricular contiene una referencia no autorizada para el programa.");

  const updated = await prisma.syllabiaCourseDefinition.update({ where: { id: definitionId }, data: { content } });
  await prisma.auditEvent.create({ data: { actorId: userId, institutionId: definition.institutionId, action: "SYLLABIA_PEDAGOGICAL_RELATIONS_UPDATED", resourceType: "SyllabiaCourseDefinition", resourceId: String(definitionId), result: "SUCCESS", changes: { referenceIds: curricularReferenceIdsFromContent(content), outcomeRelations: Array.isArray((content as Record<string, unknown>).outcomeRelations) ? ((content as Record<string, unknown>).outcomeRelations as unknown[]).length : 0, competencyRaRelations: Array.isArray((content as Record<string, unknown>).competencyRaRelations) ? ((content as Record<string, unknown>).competencyRaRelations as unknown[]).length : 0 } } });
  return updated;
}

export function sanitizeSyllabiaRichText(value: unknown) {
  if (typeof value !== "string") return value;
  return value.replace(/<(?!\/?(?:strong|em|u|p|br|ul|ol|li)\b)[^>]*>/gi, "");
}

export async function updateSyllabiaDefinitionForm(userId: number, definitionId: number, input: { content: Prisma.InputJsonValue; entryProfile: Prisma.InputJsonValue; exitProfile: Prisma.InputJsonValue; masteryCriteria: Prisma.InputJsonValue }) {
  await assertSyllabiaMutationAllowed(userId);
  assertSyllabiaOwnContent(input.content);
  assertEvaluationTotal(input.content);
  const entryProfile = sanitizeSyllabiaRichText(input.entryProfile);
  const exitProfile = sanitizeSyllabiaRichText(input.exitProfile);
  const masteryCriteria = sanitizeSyllabiaRichText(input.masteryCriteria);
  assertSyllabiaOwnContent(masteryCriteria);
  const definition = await prisma.syllabiaCourseDefinition.findUnique({ where: { id: definitionId }, select: { institutionId: true, programId: true, courseId: true, status: true, references: { select: { referenceId: true } } } });
  if (!definition) throw new Error("La definición de SyllabIA no está disponible.");
  if (definition.status === "PUBLISHED") throw new Error("Una definición publicada no se edita; crea una nueva versión.");
  await authorizeInstitutionalAction(userId, "curricular.edit", { institutionId: definition.institutionId, programId: definition.programId, courseId: definition.courseId });
  try { assertNoCurricularSourceMutation(input.content); } catch (error) {
    await prisma.auditEvent.create({ data: { actorId: userId, institutionId: definition.institutionId, action: "SYLLABIA_SOURCE_MUTATION_REJECTED", resourceType: "SyllabiaCourseDefinition", resourceId: String(definitionId), result: "DENIED", changes: { reason: "campos fuente curriculares no editables" } } });
    throw error;
  }
  assertAllowedCurricularReferences(input.content, await allowedCurricularReferenceIds(definition.institutionId, definition.programId, definition.references.map((reference) => reference.referenceId)));
  const updated = await prisma.syllabiaCourseDefinition.update({ where: { id: definitionId }, data: { content: input.content, entryProfile: entryProfile as Prisma.InputJsonValue, exitProfile: exitProfile as Prisma.InputJsonValue, masteryCriteria: masteryCriteria as Prisma.InputJsonValue } });
  await prisma.auditEvent.create({ data: { actorId: userId, institutionId: definition.institutionId, action: "SYLLABIA_DEFINITION_CONTENT_UPDATED", resourceType: "SyllabiaCourseDefinition", resourceId: String(definitionId), result: "SUCCESS", changes: { fields: ["content", "entryProfile", "exitProfile", "masteryCriteria"], pedagogicalRelations: { outcomeRelations: Array.isArray((input.content as Record<string, unknown>).outcomeRelations) ? ((input.content as Record<string, unknown>).outcomeRelations as unknown[]).length : 0, competencyRaRelations: Array.isArray((input.content as Record<string, unknown>).competencyRaRelations) ? ((input.content as Record<string, unknown>).competencyRaRelations as unknown[]).length : 0 } } } });
  return updated;
}

export async function refreshSyllabiaSourceStatus(userId: number, definitionId: number) {
  await assertSyllabiaMutationAllowed(userId);
  const definition = await prisma.syllabiaCourseDefinition.findUnique({ where: { id: definitionId }, select: { id: true, institutionId: true, programId: true, courseId: true, sourceMapId: true, sourceMapVersion: true, sourceDocumentId: true, sourceDocumentVersion: true, sourceFingerprint: true, sourceOutdated: true } });
  if (!definition) throw new Error("La definición de SyllabIA no está disponible.");
  const context = await getCurriciaContext(userId, definition.programId, definition.courseId);
  const sourceOutdated = isSyllabiaSourceOutdated(definition, context);
  if (sourceOutdated === definition.sourceOutdated) {
    await prisma.auditEvent.create({ data: { actorId: userId, institutionId: definition.institutionId, action: "SYLLABIA_SOURCE_STATUS_CHECKED", resourceType: "SyllabiaCourseDefinition", resourceId: String(definitionId), result: "SUCCESS", changes: { sourceOutdated } } });
    return { definition, sourceOutdated, context };
  }
  const updated = await prisma.syllabiaCourseDefinition.update({ where: { id: definitionId }, data: { sourceOutdated } });
  await prisma.auditEvent.create({ data: { actorId: userId, institutionId: definition.institutionId, action: "SYLLABIA_SOURCE_STATUS_REFRESHED", resourceType: "SyllabiaCourseDefinition", resourceId: String(definitionId), result: "SUCCESS", changes: { sourceOutdated } } });
  return { definition: updated, sourceOutdated, context };
}

export async function transitionSyllabiaDefinition(userId: number, definitionId: number, toStatus: SyllabiaDefinitionStatus, note?: string) {
  await assertSyllabiaMutationAllowed(userId);
  const definition = await prisma.syllabiaCourseDefinition.findUnique({ where: { id: definitionId }, select: { id: true, institutionId: true, programId: true, courseId: true, status: true, content: true, version: true, references: { include: { reference: { select: { id: true, type: true, code: true, title: true, version: true, origin: true, immutable: true } } } }, activities: { include: { activityType: { select: { id: true, baseCode: true, label: true, version: true } }, references: { select: { referenceId: true, relationType: true } } } } } });
  if (!definition) throw new Error("La definición de SyllabIA no está disponible.");
  const fromStatus = definition.status as SyllabiaDefinitionStatus;
  if (!canTransitionSyllabiaDefinition(fromStatus, toStatus)) throw new Error("La transición de estado solicitada no está permitida.");
  const permission = permissionForSyllabiaTransition(fromStatus, toStatus);
  if (!permission) throw new Error("La transición de estado no tiene un permiso válido.");
  if (toStatus === "PUBLISHED") assertPublicationReadiness(definition.content);
  await authorizeInstitutionalAction(userId, permission, { institutionId: definition.institutionId, programId: definition.programId, courseId: definition.courseId });

  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.syllabiaCourseDefinition.update({ where: { id: definitionId }, data: { status: toStatus } });
    await tx.syllabiaDefinitionEvent.create({ data: { definitionId, actorId: userId, fromStatus, toStatus, note: note?.trim() || undefined } });
    if (toStatus === "PUBLISHED") {
      const content = definition.content && typeof definition.content === "object" && !Array.isArray(definition.content) ? definition.content as Record<string, unknown> : {};
      await tx.syllabiaDefinitionSnapshot.create({ data: { definitionId, definitionVersion: definition.version, references: definition.references.map(({ reference, relationLabel }) => ({ ...reference, relationLabel })), relationships: { outcomeRelations: content.outcomeRelations ?? [], competencyRaRelations: content.competencyRaRelations ?? [] }, activities: definition.activities.map((activity) => ({ id: activity.id, name: activity.name, description: activity.description, modality: activity.modality, dedicationMinutes: activity.dedicationMinutes, position: activity.position, activityType: activity.activityType, references: activity.references })) } });
    }
    await tx.auditEvent.create({ data: { actorId: userId, institutionId: definition.institutionId, action: toStatus === "PUBLISHED" ? "SYLLABIA_DEFINITION_PUBLISHED" : toStatus === "DRAFT" ? "SYLLABIA_DEFINITION_REJECTED" : "SYLLABIA_DEFINITION_STATUS_CHANGED", resourceType: "SyllabiaCourseDefinition", resourceId: String(definitionId), result: "SUCCESS", changes: { fromStatus, toStatus } } });
    return result;
  });
  return updated;
}

export async function getSyllabiaDefinitionContract(userId: number, definitionId: number) {
  const definition = await prisma.syllabiaCourseDefinition.findUnique({
    where: { id: definitionId },
    include: { references: { include: { reference: { select: { type: true, code: true, title: true, origin: true, scope: true, version: true, status: true, immutable: true, framework: { select: { code: true, name: true, version: true } }, outgoingRelationships: { where: { status: "PUBLISHED" }, select: { id: true, toReferenceId: true, relationType: true, version: true } } } } } }, activities: { orderBy: { position: "asc" }, include: { activityType: { select: { id: true, baseCode: true, label: true, version: true } }, references: { include: { reference: { select: { id: true, type: true, code: true, title: true } } } } } } },
  });
  if (!definition) throw new Error("La definición de SyllabIA no está disponible.");
  await authorizeInstitutionalAction(userId, "curricular.read", { institutionId: definition.institutionId, programId: definition.programId, courseId: definition.courseId });
  const contract = toSyllabiaCourseDefinitionContract({ ...definition, activities: definition.activities.map((activity) => ({ id: activity.id, name: activity.name, description: activity.description, modality: activity.modality, dedicationMinutes: activity.dedicationMinutes, position: activity.position, status: activity.status, activityType: activity.activityType, references: activity.references.map(({ reference, relationType }) => ({ id: reference.id, type: reference.type, code: reference.code, title: reference.title, relationType })) })) });
  await prisma.auditEvent.create({ data: { actorId: userId, institutionId: definition.institutionId, action: "SYLLABIA_DEFINITION_READ", resourceType: "SyllabiaCourseDefinition", resourceId: String(definitionId), result: "SUCCESS", changes: { programId: definition.programId, courseId: definition.courseId, version: definition.version } } });
  return contract;
}

export async function createSyllabiaDefinition(input: CreateSyllabiaDefinitionInput) {
  await assertSyllabiaMutationAllowed(input.userId);
  assertSyllabiaOwnContent(input.content);
  assertEvaluationTotal(input.content);
  const entryProfile = sanitizeSyllabiaRichText(input.entryProfile);
  const exitProfile = sanitizeSyllabiaRichText(input.exitProfile);
  assertSyllabiaOwnContent(input.masteryCriteria);
  const context = await getCurriciaContext(input.userId, input.programId, input.courseId);
  try { assertNoCurricularSourceMutation(input.content); } catch (error) {
    await prisma.auditEvent.create({ data: { actorId: input.userId, institutionId: context.institutionId, action: "SYLLABIA_SOURCE_MUTATION_REJECTED", resourceType: "SyllabiaCourseDefinition", result: "DENIED", changes: { reason: "campos fuente curriculares no editables", programId: input.programId, courseId: input.courseId } } });
    throw error;
  }
  const sourceDocument = context.map.documents[0];
  assertAllowedCurricularReferences(input.content, await allowedCurricularReferenceIds(context.institutionId, input.programId, sourceDocument.references.map(({ reference }) => reference.id)));
  const latest = await prisma.syllabiaCourseDefinition.findFirst({
    where: { programId: input.programId, courseId: input.courseId },
    orderBy: { version: "desc" },
    select: { id: true, version: true },
  });
  const version = (latest?.version ?? 0) + 1;

  return prisma.$transaction(async (tx) => {
    const definition = await tx.syllabiaCourseDefinition.create({
      data: {
        institutionId: context.institutionId,
        programId: input.programId,
        courseId: input.courseId,
        sourceMapId: context.map.id,
        sourceDocumentId: sourceDocument.id,
        sourceMapVersion: context.map.version,
        sourceDocumentVersion: sourceDocument.version,
        sourceFingerprint: sourceFingerprint(context),
        content: asJson(input.content),
        entryProfile: asJson(entryProfile),
        exitProfile: asJson(exitProfile),
        masteryCriteria: asJson(input.masteryCriteria),
        version,
        replacesId: latest?.id,
        createdById: input.userId,
        references: {
          create: sourceDocument.references.map(({ reference }) => ({ referenceId: reference.id })),
        },
        events: { create: { actorId: input.userId, toStatus: "DRAFT", note: "Definición creada" } },
      },
      include: { references: true, events: true },
    });

    await tx.auditEvent.create({
      data: {
        actorId: input.userId,
        institutionId: context.institutionId,
        action: "SYLLABIA_DEFINITION_CREATED",
        resourceType: "SyllabiaCourseDefinition",
        resourceId: String(definition.id),
        result: "SUCCESS",
        changes: { programId: input.programId, courseId: input.courseId, sourceDocumentId: sourceDocument.id, version },
      },
    });

    return definition;
  });
}
