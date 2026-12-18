import { prisma } from "../prisma.ts";
import { buildPlaneaIAResourceDocumentContent } from "./document-policy.ts";

export async function getPlaneaIAResourceDocumentSource(input: { institutionId: number; requestId: number }) {
  const request = await prisma.planeaIAResourceRequest.findFirst({ where: { id: input.requestId, institutionId: input.institutionId, status: { not: "DRAFT" } }, select: { id: true, updatedAt: true, status: true, justification: true, program: { select: { officialName: true, localNameOverride: true } }, course: { select: { name: true } }, academicPeriod: { select: { name: true, code: true } }, requestedBy: { select: { name: true, email: true } }, items: { select: { nameSnapshot: true, category: true, quantity: true, unit: true, notes: true, neededFrom: true, neededUntil: true } } } });
  if (!request) throw new Error("La solicitud no existe, no pertenece a la IES activa o aún es un borrador.");
  return request;
}

export async function buildPlaneaIAResourceDocument(input: { institutionId: number; requestId: number; recipient: { fullName: string; roleTitle?: string | null; organization?: string | null; email?: string | null; address?: string | null } }) {
  const request = await getPlaneaIAResourceDocumentSource(input);
  return buildPlaneaIAResourceDocumentContent({ requestId: request.id, requestUpdatedAt: request.updatedAt, status: request.status, program: request.program.localNameOverride ?? request.program.officialName, course: request.course.name, period: `${request.academicPeriod.name} · ${request.academicPeriod.code}`, justification: request.justification, requester: request.requestedBy.name ?? request.requestedBy.email ?? "Docente sin nombre", items: request.items.map((item) => ({ name: item.nameSnapshot, category: item.category, quantity: item.quantity, unit: item.unit, notes: item.notes, neededFrom: item.neededFrom, neededUntil: item.neededUntil })), recipient: input.recipient });
}
