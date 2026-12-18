import type { Prisma, PlaneaIAResourceCategory, PlaneaIAResourceRequestStatus } from "../../generated/prisma/client.ts";
import { authorizeInstitutionalAction } from "../institutional-authorization.ts";
import { prisma } from "../prisma.ts";
import { assertPlaneaIAInstitutionScope, assertPlaneaIAResourceRequestTransition, PlaneaIAServiceError } from "./policy.ts";
import { assertPlaneaIAResourceDecisionAuthorization, type PlaneaIAResourceDecisionMode } from "./resource-authorization-policy.ts";

export { assertPlaneaIAInstitutionScope, assertPlaneaIAResourceRequestTransition, PlaneaIAServiceError } from "./policy.ts";

async function getPlaneaIAResponsibilityScopes(actorId: number, institutionId: number) {
  const [direct, profiles] = await Promise.all([
    prisma.responsibilityAssignment.findMany({ where: { userId: actorId, institutionId, status: "ACTIVE", responsibility: { isActive: true, code: { in: ["DIRECTOR_PROGRAMA", "DECANO", "VICERRECTOR_ACADEMICO", "RECTOR"] } } }, select: { scopeType: true, scopeId: true, responsibility: { select: { code: true } } } }),
    prisma.userSecurityProfileAssignment.findMany({ where: { userId: actorId, institutionId, status: "ACTIVE", profile: { type: "INSTITUTIONAL", status: "ACTIVE", responsibilities: { some: { responsibility: { isActive: true, code: { in: ["DIRECTOR_PROGRAMA", "DECANO", "VICERRECTOR_ACADEMICO", "RECTOR"] } } } } } }, select: { scopeType: true, scopeId: true, profile: { select: { responsibilities: { where: { responsibility: { isActive: true, code: { in: ["DIRECTOR_PROGRAMA", "DECANO", "VICERRECTOR_ACADEMICO", "RECTOR"] } } }, select: { responsibility: { select: { code: true } } } } } } } }),
  ]);
  return [
    ...direct.map((assignment) => ({ code: assignment.responsibility.code, scopeType: assignment.scopeType, scopeId: assignment.scopeId })),
    ...profiles.flatMap((assignment) => assignment.profile.responsibilities.map(({ responsibility }) => ({ code: responsibility.code, scopeType: assignment.scopeType ?? "INSTITUTION", scopeId: assignment.scopeId }))),
  ];
}

function assertRequestInput(input: { institutionId: number; programId: number; courseId: number; academicPeriodId: number; justification: string; items: Array<{ nameSnapshot: string; category: PlaneaIAResourceCategory; unit: string; quantity: number }> }) {
  assertPlaneaIAInstitutionScope([input.institutionId, input.programId, input.courseId, input.academicPeriodId]);
  if (!input.justification.trim() || !input.items.length) throw new PlaneaIAServiceError("INVALID_INPUT", "La solicitud requiere justificación y al menos un recurso.");
  if (input.items.some((item) => !item.nameSnapshot.trim() || !item.unit.trim() || !Number.isInteger(item.quantity) || item.quantity <= 0)) throw new PlaneaIAServiceError("INVALID_INPUT", "Cada recurso debe tener nombre, unidad y cantidad positiva.");
}

export async function createPlaneaIAResourceRequest(input: {
  actorId: number;
  institutionId: number;
  programId: number;
  courseId: number;
  academicPeriodId: number;
  sessionPlanId?: number | null;
  justification: string;
  items: Array<{ resourceId?: number | null; nameSnapshot: string; category: PlaneaIAResourceCategory; unit: string; quantity: number; neededFrom?: Date | null; neededUntil?: Date | null; notes?: string | null }>;
}) {
  assertRequestInput(input);
  await authorizeInstitutionalAction(input.actorId, "curricular.read_assigned", { institutionId: input.institutionId, programId: input.programId, courseId: input.courseId });
  return prisma.$transaction(async (tx) => {
    const [program, course, period, plan] = await Promise.all([
      tx.academicProgramCatalogEntry.findFirst({ where: { id: input.programId, institutionId: input.institutionId, isEnabled: true, officialStatus: "ACTIVE" }, select: { id: true } }),
      tx.academicCourseCatalog.findFirst({ where: { id: input.courseId, institutionId: input.institutionId, isEnabled: true }, select: { id: true } }),
      tx.academicPeriod.findFirst({ where: { id: input.academicPeriodId, institutionId: input.institutionId, status: { not: "ARCHIVED" } }, select: { id: true } }),
      input.sessionPlanId ? tx.planeaIASessionPlan.findFirst({ where: { id: input.sessionPlanId, institutionId: input.institutionId, programId: input.programId, courseId: input.courseId, academicPeriodId: input.academicPeriodId }, select: { id: true } }) : null,
    ]);
    if (!program || !course || !period || (input.sessionPlanId && !plan)) throw new PlaneaIAServiceError("INVALID_SCOPE", "La solicitud mezcla recursos que no pertenecen a la IES o al contexto académico.");
    const request = await tx.planeaIAResourceRequest.create({ data: { institutionId: input.institutionId, programId: input.programId, courseId: input.courseId, academicPeriodId: input.academicPeriodId, sessionPlanId: input.sessionPlanId ?? null, requestedById: input.actorId, justification: input.justification.trim(), items: { create: input.items.map((item) => ({ institutionId: input.institutionId, resourceId: item.resourceId ?? null, nameSnapshot: item.nameSnapshot.trim(), category: item.category, unit: item.unit.trim(), quantity: item.quantity, neededFrom: item.neededFrom ?? null, neededUntil: item.neededUntil ?? null, notes: item.notes?.trim() || null })) } }, include: { items: true } });
    await tx.auditEvent.create({ data: { actorId: input.actorId, institutionId: input.institutionId, action: "PLANEAIA_RESOURCE_REQUEST_CREATED", resourceType: "PlaneaIAResourceRequest", resourceId: String(request.id), result: "SUCCESS", changes: { programId: input.programId, courseId: input.courseId, academicPeriodId: input.academicPeriodId, sessionPlanId: input.sessionPlanId ?? null, itemCount: request.items.length } } });
    return request;
  });
}

export async function updatePlaneaIAResourceRequestDraft(input: { actorId: number; requestId: number; justification: string; items: Array<{ resourceId?: number | null; nameSnapshot: string; category: PlaneaIAResourceCategory; unit: string; quantity: number; neededFrom?: Date | null; neededUntil?: Date | null; notes?: string | null }> }) {
  const current = await prisma.planeaIAResourceRequest.findUnique({ where: { id: input.requestId }, select: { id: true, institutionId: true, programId: true, courseId: true, academicPeriodId: true, status: true, requestedById: true } });
  if (!current) throw new PlaneaIAServiceError("NOT_FOUND", "La solicitud de recursos no existe.");
  if (current.status !== "DRAFT" || current.requestedById !== input.actorId) throw new PlaneaIAServiceError("INVALID_INPUT", "Solo puedes editar tus propios borradores.");
  assertRequestInput({ institutionId: current.institutionId, programId: current.programId, courseId: current.courseId, academicPeriodId: current.academicPeriodId, justification: input.justification, items: input.items });
  await authorizeInstitutionalAction(input.actorId, "curricular.read_assigned", { institutionId: current.institutionId, programId: current.programId, courseId: current.courseId });
  return prisma.$transaction(async (tx) => {
    await tx.planeaIAResourceRequestItem.deleteMany({ where: { requestId: current.id, institutionId: current.institutionId } });
    const request = await tx.planeaIAResourceRequest.update({ where: { id: current.id, status: "DRAFT" }, data: { justification: input.justification.trim(), items: { create: input.items.map((item) => ({ institutionId: current.institutionId, resourceId: item.resourceId ?? null, nameSnapshot: item.nameSnapshot.trim(), category: item.category, unit: item.unit.trim(), quantity: item.quantity, neededFrom: item.neededFrom ?? null, neededUntil: item.neededUntil ?? null, notes: item.notes?.trim() || null })) } }, include: { items: true } });
    await tx.auditEvent.create({ data: { actorId: input.actorId, institutionId: current.institutionId, action: "PLANEAIA_RESOURCE_REQUEST_DRAFT_UPDATED", resourceType: "PlaneaIAResourceRequest", resourceId: String(request.id), result: "SUCCESS", changes: { itemCount: request.items.length } } });
    return request;
  });
}

export async function transitionPlaneaIAResourceRequest(input: { actorId: number; requestId: number; toStatus: PlaneaIAResourceRequestStatus; note?: string; mode?: PlaneaIAResourceDecisionMode }) {
  const current = await prisma.planeaIAResourceRequest.findUnique({ where: { id: input.requestId }, select: { id: true, institutionId: true, programId: true, courseId: true, status: true, requestedById: true, program: { select: { facultyId: true } } } });
  if (!current) throw new PlaneaIAServiceError("NOT_FOUND", "La solicitud de recursos no existe.");
  assertPlaneaIAResourceRequestTransition(current.status, input.toStatus);
  const mode = input.mode ?? "ORDINARY";
  const action = current.status === "DRAFT" && input.toStatus === "SUBMITTED" ? "curricular.read_assigned" : "curricular.review";
  await authorizeInstitutionalAction(input.actorId, action, { institutionId: current.institutionId, programId: current.programId, courseId: current.courseId, facultyId: current.program.facultyId });
  if (current.status === "DRAFT" && input.toStatus === "SUBMITTED") {
    if (current.requestedById !== input.actorId) throw new PlaneaIAServiceError("INVALID_SCOPE", "Solo quien creó la solicitud puede enviarla.");
  } else {
    const responsibilities = await getPlaneaIAResponsibilityScopes(input.actorId, current.institutionId);
    assertPlaneaIAResourceDecisionAuthorization({ responsibilities, programId: current.programId, facultyId: current.program.facultyId, toStatus: input.toStatus, mode, note: input.note });
  }
  return prisma.$transaction(async (tx) => {
    const locked = await tx.planeaIAResourceRequest.findUnique({ where: { id: input.requestId }, select: { id: true, institutionId: true, programId: true, courseId: true, status: true } });
    if (!locked) throw new PlaneaIAServiceError("NOT_FOUND", "La solicitud de recursos no existe.");
    assertPlaneaIAResourceRequestTransition(locked.status, input.toStatus);
    const terminal = ["APPROVED", "APPROVED_WITH_CHANGES", "REJECTED"].includes(input.toStatus);
    const request = await tx.planeaIAResourceRequest.update({ where: { id: input.requestId }, data: { status: input.toStatus, decisionNote: input.note?.trim() || null, decidedById: terminal ? input.actorId : null, decidedAt: terminal ? new Date() : null } });
    await tx.planeaIAResourceRequestReview.create({ data: { institutionId: request.institutionId, requestId: request.id, reviewerId: input.actorId, fromStatus: locked.status, toStatus: input.toStatus, note: input.note?.trim() || null } });
    await tx.auditEvent.create({ data: { actorId: input.actorId, institutionId: request.institutionId, action: "PLANEAIA_RESOURCE_REQUEST_STATUS_CHANGED", resourceType: "PlaneaIAResourceRequest", resourceId: String(request.id), result: "SUCCESS", changes: { fromStatus: locked.status, toStatus: input.toStatus, decisionMode: mode, hasDecisionNote: Boolean(input.note?.trim()) } } });
    return request;
  });
}

export async function createPlaneaIADocument(input: { actorId: number; institutionId: number; requestId: number; recipient: { fullName: string; roleTitle?: string | null; organization?: string | null; email?: string | null; address?: string | null }; documentType: string; format: string; content: Prisma.InputJsonValue }) {
  if (!input.recipient.fullName.trim() || !input.documentType.trim() || !input.format.trim()) throw new PlaneaIAServiceError("INVALID_INPUT", "El destinatario y el tipo de documento son obligatorios.");
  const request = await prisma.planeaIAResourceRequest.findFirst({ where: { id: input.requestId, institutionId: input.institutionId }, select: { id: true, institutionId: true, sessionPlanId: true } });
  if (!request) throw new PlaneaIAServiceError("INVALID_SCOPE", "La solicitud no pertenece a la IES activa.");
  await authorizeInstitutionalAction(input.actorId, "curricular.read", { institutionId: input.institutionId });
  return prisma.$transaction(async (tx) => {
    const recipient = await tx.planeaIARequestRecipient.create({ data: { institutionId: input.institutionId, requestId: input.requestId, fullName: input.recipient.fullName.trim(), roleTitle: input.recipient.roleTitle?.trim() || null, organization: input.recipient.organization?.trim() || null, email: input.recipient.email?.trim() || null, address: input.recipient.address?.trim() || null, snapshot: input.recipient as Prisma.InputJsonValue } });
    const previous = await tx.planeaIAGeneratedDocument.findFirst({ where: { institutionId: input.institutionId, requestId: input.requestId, documentType: input.documentType.trim() }, orderBy: { version: "desc" }, select: { version: true } });
    const document = await tx.planeaIAGeneratedDocument.create({ data: { institutionId: input.institutionId, requestId: request.id, sessionPlanId: request.sessionPlanId, recipientId: recipient.id, documentType: input.documentType.trim(), format: input.format.trim(), version: (previous?.version ?? 0) + 1, recipientSnapshot: input.recipient as Prisma.InputJsonValue, content: input.content, createdById: input.actorId } });
    await tx.auditEvent.create({ data: { actorId: input.actorId, institutionId: input.institutionId, action: "PLANEAIA_DOCUMENT_GENERATED", resourceType: "PlaneaIAGeneratedDocument", resourceId: String(document.id), result: "SUCCESS", changes: { requestId: input.requestId, documentType: document.documentType, version: document.version, recipientCaptured: true } } });
    return document;
  });
}
