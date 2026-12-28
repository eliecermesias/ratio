"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireCurriciaUser, requireProgramScope } from "@/lib/curricia/access";
import { assertSyllabiaMutationAllowed } from "@/lib/syllabia/access";

function value(form: FormData, key: string) { return String(form.get(key) ?? "").trim(); }
function integer(form: FormData, key: string) { const parsed = Number(value(form, key)); return Number.isFinite(parsed) && parsed >= 0 ? parsed : null; }

export async function createSyllabiaCourseDocument(form: FormData) {
  const userId = await requireCurriciaUser();
  await assertSyllabiaMutationAllowed(userId);
  const programId = Number(value(form, "programId"));
  const mapId = Number(value(form, "mapId"));
  const mapCourseId = Number(value(form, "courseId"));
  const label = value(form, "label") || "Microcurrículo";
  if (!programId || !mapId || !mapCourseId) throw new Error("Curso y malla son obligatorios.");
  const program = await requireProgramScope(userId, programId, "curricular.edit");
  const courseInMap = await prisma.curriculumMapCourse.findFirst({ where: { id: mapCourseId, mapId, map: { programId } }, select: { courseId: true } });
  if (!courseInMap) throw new Error("El curso no pertenece a la malla seleccionada.");
  const characterization = {
    formationLevel: value(form, "formationLevel"),
    courseNature: value(form, "courseNature"),
    habilitable: value(form, "habilitable"),
    minimumHabilitationGrade: value(form, "minimumHabilitationGrade"),
    homologable: value(form, "homologable"),
    modality: value(form, "modality"),
    teacherAccompanimentHours: integer(form, "teacherAccompanimentHours"),
    independentWorkHours: integer(form, "independentWorkHours"),
  };
  await prisma.courseCurricularDocument.create({ data: { institutionId: program.institutionId, programId, mapId, courseId: courseInMap.courseId, content: { characterization }, label, createdById: userId, events: { create: { actorId: userId, toStatus: "DRAFT", note: "Documento creado desde SyllabIA." } } } });
  revalidatePath("/syllabia");
}

export async function updateSyllabiaCourseDocument(form: FormData) {
  const userId = await requireCurriciaUser();
  await assertSyllabiaMutationAllowed(userId);
  const id = Number(value(form, "documentId"));
  const document = await prisma.courseCurricularDocument.findUnique({ where: { id }, select: { id: true, programId: true, status: true } });
  if (!document) throw new Error("Documento no encontrado.");
  if (document.status === "ARCHIVED" || document.status === "OBSOLETE") throw new Error("El documento es de solo lectura.");
  await requireProgramScope(userId, document.programId, "curricular.edit");
  const characterization = {
    formationLevel: value(form, "formationLevel"), courseNature: value(form, "courseNature"), habilitable: value(form, "habilitable"),
    minimumHabilitationGrade: value(form, "minimumHabilitationGrade"), homologable: value(form, "homologable"), modality: value(form, "modality"),
    teacherAccompanimentHours: integer(form, "teacherAccompanimentHours"), independentWorkHours: integer(form, "independentWorkHours"),
  };
  await prisma.courseCurricularDocument.update({ where: { id }, data: { content: { characterization } } });
  revalidatePath("/syllabia");
}

export async function deleteSyllabiaCourseDocument(form: FormData) {
  const userId = await requireCurriciaUser();
  await assertSyllabiaMutationAllowed(userId);
  const id = Number(value(form, "documentId"));
  const document = await prisma.courseCurricularDocument.findUnique({ where: { id }, select: { id: true, programId: true, status: true, syllabiaDefinitions: { select: { id: true }, take: 1 } } });
  if (!document) throw new Error("Documento no encontrado.");
  if (document.syllabiaDefinitions.length) throw new Error("No se puede eliminar un documento que ya tiene elementos de SyllabIA.");
  await requireProgramScope(userId, document.programId, "curricular.edit");
  await prisma.$transaction(async (tx) => {
    await tx.courseDocumentReference.deleteMany({ where: { documentId: id } });
    await tx.courseDocumentEvent.deleteMany({ where: { documentId: id } });
    await tx.courseCurricularDocument.delete({ where: { id } });
  });
  revalidatePath("/syllabia");
}
