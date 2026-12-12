import { prisma } from "../prisma.ts";
import { requireInstitutionalProgramAction } from "../institutional-authorization.ts";

export async function getCurriciaContext(userId: number, programId: number, courseId: number) {
  // SyllabIA también es editable por perfiles institucionales (director,
  // decano, vicerrectoría) que pueden no tener una asignación docente.
  const program = await requireInstitutionalProgramAction(userId, programId, "curricular.read", courseId);
  const map = await prisma.curriculumMap.findFirst({
    where: { programId, institutionId: program.institutionId, status: { in: ["DRAFT", "CURRENT"] } },
    orderBy: [{ status: "asc" }, { version: "desc" }],
    include: {
      terms: { orderBy: { number: "asc" } },
      courses: {
        where: { courseId },
        include: {
          course: true,
          term: true,
          prerequisiteOf: { include: { dependentCourse: { include: { course: true } } } },
          dependentOn: { include: { prerequisiteCourse: { include: { course: true } } } },
        },
      },
      documents: {
        where: { status: { in: ["DRAFT", "IN_REVIEW", "APPROVED", "CURRENT"] }, courseId },
        orderBy: { version: "desc" },
        include: { course: true, references: { include: { reference: true } } },
      },
    },
  });

  if (!map) throw new Error("No hay una malla vigente o en borrador autorizada.");
  if (!map.courses.length) throw new Error("El curso no pertenece a la malla autorizada.");
  if (!map.documents.length) throw new Error("No hay un documento curricular vigente o en borrador autorizado.");

  return {
    contractVersion: "curricia-context.v1" as const,
    institutionId: program.institutionId,
    programId,
    map: {
      id: map.id,
      version: map.version,
      status: map.status,
      terms: map.terms,
      courses: map.courses,
      documents: map.documents,
    },
  };
}
