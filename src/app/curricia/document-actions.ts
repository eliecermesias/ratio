"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireCurriciaUser, requireProgramScope } from "@/lib/curricia/access";
import { canTransitionDocument } from "@/lib/curricia/document-state";

function value(form: FormData, key: string) { return String(form.get(key) ?? "").trim(); }

export async function createCourseDocument(form: FormData) {
  const userId = await requireCurriciaUser();
  const programId = Number(value(form, "programId"));
  const mapId = Number(value(form, "mapId"));
  const courseId = Number(value(form, "courseId"));
  const academicPeriod = value(form, "academicPeriod");
  const label = value(form, "label");
  const replacesId = Number(value(form, "replacesId")) || null;
  if (!programId || !mapId || !courseId || !academicPeriod) throw new Error("Curso, malla y período académico son obligatorios.");
  const program = await requireProgramScope(userId, programId, "curricular.edit");
  const configuration = await prisma.programCurricularConfiguration.findUnique({ where: { programId }, select: { documentLabel: true } });
  const courseInMap = await prisma.curriculumMapCourse.findFirst({ where: { id: courseId, mapId, map: { programId } }, select: { courseId: true } });
  if (!courseInMap) throw new Error("El curso no pertenece a la malla seleccionada.");
  if (replacesId) {
    const original = await prisma.courseCurricularDocument.findFirst({ where: { id: replacesId, programId, courseId: courseInMap.courseId }, select: { id: true } });
    if (!original) throw new Error("El documento reemplazado no pertenece al mismo curso y programa.");
  }
  await prisma.courseCurricularDocument.create({ data: { institutionId: program.institutionId, programId, mapId, courseId: courseInMap.courseId, academicPeriod, label: label || configuration?.documentLabel || "Microcurrículo", replacesId, createdById: userId, events: { create: { actorId: userId, toStatus: "DRAFT", note: replacesId ? "Documento de reemplazo creado." : "Documento creado." } } } });
  revalidatePath("/curricia/documentos");
}

export async function transitionCourseDocument(form: FormData) {
  const userId = await requireCurriciaUser();
  const id = Number(value(form, "documentId"));
  const toStatus = value(form, "toStatus") as "DRAFT" | "IN_REVIEW" | "APPROVED" | "CURRENT" | "OBSOLETE" | "ARCHIVED";
  const document = await prisma.courseCurricularDocument.findUnique({ where: { id }, select: { id: true, programId: true, courseId: true, replacesId: true, status: true } });
  if (!document) throw new Error("Documento no encontrado.");
  await requireProgramScope(userId, document.programId, toStatus === "CURRENT" ? "curricular.publish" : "curricular.review");
  if (!canTransitionDocument(document.status, toStatus)) throw new Error("La transición de estado no está permitida.");
  await prisma.$transaction(async (tx) => {
    await tx.courseCurricularDocument.update({ where: { id }, data: { status: toStatus } });
    await tx.courseDocumentEvent.create({ data: { documentId: id, actorId: userId, fromStatus: document.status, toStatus, note: value(form, "note") || null } });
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
  const type = value(form, "type") as "COMPETENCY" | "OA" | "RA" | "EVIDENCE" | "FRAMEWORK_CRITERION";
  const code = value(form, "code");
  const title = value(form, "title");
  const frameworkCode = value(form, "frameworkCode") || null;
  const document = await prisma.courseCurricularDocument.findUnique({ where: { id: documentId }, select: { id: true, programId: true, institutionId: true, status: true } });
  if (!document || !type || !code || !title) throw new Error("Referencia curricular incompleta.");
  await requireProgramScope(userId, document.programId, "curricular.edit");
  if (document.status === "ARCHIVED" || document.status === "OBSOLETE") throw new Error("No se puede editar un documento histórico.");
  const reference = await prisma.curricularReference.upsert({ where: { programId_type_code: { programId: document.programId, type, code } }, create: { institutionId: document.institutionId, programId: document.programId, type, code, title, frameworkCode }, update: { title, frameworkCode, isActive: true } });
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
