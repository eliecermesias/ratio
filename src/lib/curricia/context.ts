import { prisma } from "../prisma.ts";
import { requireInstitutionalProgramAction } from "../institutional-authorization.ts";

export async function getCurriciaContext(
  userId: number,
  programId: number,
  courseId: number,
) {
  // SyllabIA también es editable por perfiles institucionales (director,
  // decano, vicerrectoría) que pueden no tener una asignación docente.
  const program = await requireInstitutionalProgramAction(
    userId,
    programId,
    "curricular.read",
    courseId,
  );
  const map = await prisma.curriculumMap.findFirst({
    where: {
      programId,
      institutionId: program.institutionId,
      status: "CURRENT",
    },
    orderBy: { version: "desc" },
    include: {
      terms: { orderBy: { number: "asc" } },
      courses: {
        where: { courseId },
        include: {
          course: true,
          term: true,
          prerequisiteOf: {
            include: { dependentCourse: { include: { course: true } } },
          },
          dependentOn: {
            include: { prerequisiteCourse: { include: { course: true } } },
          },
        },
      },
      documents: {
        where: {
          status: { in: ["DRAFT", "IN_REVIEW", "APPROVED", "CURRENT"] },
          courseId,
        },
        orderBy: { version: "desc" },
        include: {
          course: true,
          references: {
            include: {
              reference: {
                include: {
                  framework: true,
                  outgoingRelationships: { where: { status: "PUBLISHED" } },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!map)
    throw new Error(
      "No hay una malla publicada autorizada. CurricIA debe publicar la malla antes de usarla como fuente oficial.",
    );
  if (!map.courses.length)
    throw new Error("El curso no pertenece a la malla autorizada.");
  if (!map.documents.length)
    throw new Error(
      "No hay un documento curricular vigente o en borrador autorizado.",
    );

  const activityTypes = await prisma.syllabiaActivityType.findMany({
    where: {
      OR: [
        { institutionId: program.institutionId },
        { institutionId: null, isBase: true },
      ],
      status: "ACTIVE",
    },
    select: {
      id: true,
      baseCode: true,
      code: true,
      label: true,
      category: true,
      description: true,
      mainCompetence: true,
      version: true,
      status: true,
      isBase: true,
    },
    orderBy: [{ label: "asc" }, { version: "desc" }],
  });

  const documents = map.documents.map((document) => ({
    id: document.id,
    institutionId: document.institutionId,
    programId: document.programId,
    mapId: document.mapId,
    courseId: document.courseId,
    academicPeriod: document.academicPeriod,
    label: document.label,
    status: document.status,
    version: document.version,
    content: document.content,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
    references: document.references.map(({ id, relationLabel, reference }) => ({
      id,
      relationLabel,
      reference: {
        id: reference.id,
        type: reference.type,
        code: reference.code,
        title: reference.title,
        titleEnglish: reference.titleEnglish,
        origin: reference.origin,
        scope: reference.scope,
        scopeLabel: reference.scopeLabel,
        version: reference.version,
        status: reference.status,
        immutable: reference.immutable,
        framework: reference.framework
          ? {
              code: reference.framework.code,
              name: reference.framework.name,
              version: reference.framework.version,
            }
          : null,
        relationships: reference.outgoingRelationships
          .filter((relationship) => relationship.status === "PUBLISHED")
          .map(
            ({ id: relationshipId, toReferenceId, relationType, version }) => ({
              id: relationshipId,
              toReferenceId,
              relationType,
              version,
            }),
          ),
        updatedAt: reference.updatedAt,
      },
    })),
  }));

  return {
    contractVersion: "curricia-context.v1" as const,
    institutionId: program.institutionId,
    programId,
    map: {
      id: map.id,
      version: map.version,
      status: map.status,
      terms: map.terms.map((term) => ({
        id: term.id,
        number: term.number,
        label: term.label,
        durationWeeks: term.durationWeeks,
      })),
      courses: map.courses.map((item) => ({
        id: item.id,
        courseId: item.courseId,
        type: item.type,
        area: item.area,
        position: item.position,
        term: {
          id: item.term.id,
          number: item.term.number,
          label: item.term.label,
          durationWeeks: item.term.durationWeeks,
        },
        course: {
          id: item.course.id,
          code: item.course.code,
          abbreviation: item.course.abbreviation,
          name: item.course.name,
          credits: item.course.credits,
        },
        prerequisiteOf: item.prerequisiteOf.map((edge) => ({
          id: edge.id,
          dependentCourseId: edge.dependentCourseId,
          dependentCourse: {
            id: edge.dependentCourse.id,
            code: edge.dependentCourse.course.code,
            name: edge.dependentCourse.course.name,
          },
        })),
        dependentOn: item.dependentOn.map((edge) => ({
          id: edge.id,
          prerequisiteCourseId: edge.prerequisiteCourseId,
          prerequisiteCourse: {
            id: edge.prerequisiteCourse.course.id,
            code: edge.prerequisiteCourse.course.code,
            name: edge.prerequisiteCourse.course.name,
          },
        })),
      })),
      documents,
    },
    activities: activityTypes,
  };
}
