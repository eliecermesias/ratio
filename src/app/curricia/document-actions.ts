"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { requireCurriciaUser, requireProgramScope } from "@/lib/curricia/access";
import { canTransitionDocument } from "@/lib/curricia/document-state";

function value(form: FormData, key: string) { return String(form.get(key) ?? "").trim(); }

export async function transitionCourseDocument(form: FormData) {
  const userId = await requireCurriciaUser();
  const id = Number(value(form, "documentId"));
  const toStatus = value(form, "toStatus") as "DRAFT" | "IN_REVIEW" | "APPROVED" | "CURRENT" | "OBSOLETE" | "ARCHIVED";
  const document = await prisma.courseCurricularDocument.findUnique({ where: { id }, select: { id: true, programId: true, courseId: true, replacesId: true, status: true, version: true, content: true, references: { include: { reference: { select: { id: true, type: true, code: true, title: true, version: true, origin: true, immutable: true } } } } } });
  if (!document) throw new Error("Documento no encontrado.");
  await requireProgramScope(userId, document.programId, toStatus === "CURRENT" ? "curricular.publish" : "curricular.review");
  if (!canTransitionDocument(document.status, toStatus)) throw new Error("La transición de estado no está permitida.");
  await prisma.$transaction(async (tx) => {
    await tx.courseCurricularDocument.update({ where: { id }, data: { status: toStatus } });
    await tx.courseDocumentEvent.create({ data: { documentId: id, actorId: userId, fromStatus: document.status, toStatus, note: value(form, "note") || null } });
    if (toStatus === "CURRENT") await tx.courseDocumentSnapshot.create({ data: { documentId: id, documentVersion: document.version, content: (document.content ?? {}) as Prisma.InputJsonValue, references: document.references.map(({ reference, relationLabel }) => ({ ...reference, relationLabel })) } });
    if (toStatus === "CURRENT") {
      const oldDocuments = await tx.courseCurricularDocument.findMany({ where: { id: { not: id }, programId: document.programId, courseId: document.courseId, status: "CURRENT" }, select: { id: true } });
      await tx.courseCurricularDocument.updateMany({ where: { id: { in: oldDocuments.map((item) => item.id) } }, data: { status: "OBSOLETE" } });
      if (document.replacesId && !oldDocuments.some((item) => item.id === document.replacesId)) await tx.courseCurricularDocument.update({ where: { id: document.replacesId }, data: { status: "OBSOLETE" } });
      if (document.replacesId) await tx.courseDocumentEvent.create({ data: { documentId: document.replacesId, actorId: userId, fromStatus: "CURRENT", toStatus: "OBSOLETE", note: "Reemplazado por el documento " + id + "." } });
    }
  });
  revalidatePath("/curricia/documentos");
}

export async function saveCourseDocumentContent(form: FormData) {
  const userId = await requireCurriciaUser();
  const id = Number(value(form, "documentId"));
  const document = await prisma.courseCurricularDocument.findUnique({ where: { id }, select: { id: true, programId: true, status: true, content: true } });
  if (!document) throw new Error("Documento no encontrado.");
  await requireProgramScope(userId, document.programId, "curricular.edit");
  if (document.status === "ARCHIVED" || document.status === "OBSOLETE") throw new Error("Los documentos obsoletos o archivados son de solo lectura.");
  const content = { results: value(form, "results"), contents: value(form, "contents"), activities: value(form, "activities"), evidences: value(form, "evidences"), evaluation: value(form, "evaluation"), resources: value(form, "resources"), bibliography: value(form, "bibliography") };
  await prisma.courseCurricularDocument.update({ where: { id }, data: { content } });
  revalidatePath("/curricia/documentos/" + id);
}

export async function addDocumentReference(form: FormData) {
  const userId = await requireCurriciaUser();
  const documentId = Number(value(form, "documentId"));
  const type = value(form, "type") as "PEO" | "COMPETENCY" | "OA" | "RA" | "EVIDENCE" | "FRAMEWORK_CRITERION";
  const code = value(form, "code");
  const title = value(form, "title");
  const frameworkCode = value(form, "frameworkCode") || null;
  const document = await prisma.courseCurricularDocument.findUnique({ where: { id: documentId }, select: { id: true, programId: true, institutionId: true, status: true } });
  if (!document || !type || !code || !title) throw new Error("Referencia curricular incompleta.");
  await requireProgramScope(userId, document.programId, "curricular.edit");
  if (document.status === "ARCHIVED" || document.status === "OBSOLETE") throw new Error("No se puede editar un documento histórico.");
  const current = await prisma.curricularReference.findFirst({ where: { programId: document.programId, type, code }, orderBy: { version: "desc" } });
  if (current?.immutable || current?.frameworkId) throw new Error("Las referencias externas son de solo lectura y no se pueden modificar desde CurricIA.");
  const reference = current
    ? await prisma.curricularReference.update({ where: { id: current.id }, data: { title, frameworkCode, isActive: true, status: "DRAFT" } })
    : await prisma.curricularReference.create({ data: { institutionId: document.institutionId, programId: document.programId, type, code, title, frameworkCode, origin: "PROGRAM", scope: "PROGRAM", version: 1, status: "DRAFT" } });
  await prisma.courseDocumentReference.upsert({ where: { documentId_referenceId: { documentId, referenceId: reference.id } }, create: { documentId, referenceId: reference.id, relationLabel: frameworkCode ? "Marco " + frameworkCode : null }, update: { relationLabel: frameworkCode ? "Marco " + frameworkCode : null } });
  revalidatePath("/curricia/documentos/" + documentId);
}

export async function removeDocumentReference(form: FormData) {
  const userId = await requireCurriciaUser();
  const documentId = Number(value(form, "documentId"));
  const referenceId = Number(value(form, "referenceId"));
  const document = await prisma.courseCurricularDocument.findUnique({ where: { id: documentId }, select: { programId: true, status: true } });
  if (!document) throw new Error("Documento no encontrado.");
  await requireProgramScope(userId, document.programId, "curricular.edit");
  if (document.status === "ARCHIVED" || document.status === "OBSOLETE") throw new Error("No se puede editar un documento histórico.");
  await prisma.courseDocumentReference.deleteMany({ where: { documentId, referenceId } });
  revalidatePath("/curricia/documentos/" + documentId);
}
