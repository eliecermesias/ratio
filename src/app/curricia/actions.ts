"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import {
  requireCurriciaUser,
  requireProgramScope,
} from "@/lib/curricia/access";
import { validateDependencyEdge } from "@/lib/curricia/graph";
import {
  isAllowedCourseFile,
  storeCourseAttachment,
} from "@/lib/curricia/course-file-storage";

function text(form: FormData, key: string) {
  return String(form.get(key) ?? "").trim();
}

export async function createCurricularCourse(form: FormData) {
  const userId = await requireCurriciaUser();
  const programId = Number(text(form, "programId"));
  const termNumber = Number(text(form, "termNumber"));
  const name = text(form, "name");
  const code = text(form, "code") || null;
  const abbreviation = text(form, "abbreviation") || null;
  const credits = Number(text(form, "credits"));
  if (
    !Number.isInteger(programId) ||
    !Number.isInteger(termNumber) ||
    termNumber < 1 ||
    !name ||
    !Number.isInteger(credits) ||
    credits < 1 ||
    credits > 30
  ) {
    throw new Error("Completa nombre y créditos válidos.");
  }
  const program = await requireProgramScope(
    userId,
    programId,
    "curricular.edit",
  );
  const configuration = await prisma.programCurricularConfiguration.findUnique({
    where: { programId },
    select: { periodCount: true, periodLabel: true, periodDurationWeeks: true },
  });
  if (!configuration || configuration.periodCount < 1)
    throw new Error("Configura primero la cantidad de períodos del programa.");
  if (termNumber > configuration.periodCount)
    throw new Error(
      "El período seleccionado no existe en la configuración del programa.",
    );

  const createdCourse = await prisma.$transaction(async (tx) => {
    const existing = code
      ? await tx.academicCourseCatalog.findFirst({
          where: { institutionId: program.institutionId, code },
        })
      : null;
    const course = existing
      ? await tx.academicCourseCatalog.update({
          where: { id: existing.id },
          data: { abbreviation, name, credits, isEnabled: true },
        })
      : await tx.academicCourseCatalog.create({
          data: {
            institutionId: program.institutionId,
            code,
            abbreviation,
            name,
            credits,
          },
        });
    await tx.programCourseCatalogLink.upsert({
      where: { programId_courseId: { programId, courseId: course.id } },
      create: { programId, courseId: course.id },
      update: {},
    });
    let map = await tx.curriculumMap.findFirst({
      where: { programId, status: "DRAFT" },
      orderBy: { version: "desc" },
    });
    if (!map) {
      const latest = await tx.curriculumMap.aggregate({
        where: { programId },
        _max: { version: true },
      });
      map = await tx.curriculumMap.create({
        data: {
          institutionId: program.institutionId,
          programId,
          version: (latest._max.version ?? 0) + 1,
          createdById: userId,
          status: "DRAFT",
        },
      });
    }
    const existingTerms = await tx.curriculumMapTerm.count({
      where: { mapId: map.id },
    });
    if (existingTerms !== configuration.periodCount) {
      await tx.curriculumMapTerm.createMany({
        data: Array.from({ length: configuration.periodCount }, (_, index) => ({
          mapId: map!.id,
          number: index + 1,
          label: configuration.periodLabel + " " + (index + 1),
          durationWeeks: configuration.periodDurationWeeks,
        })),
        skipDuplicates: true,
      });
    }
    const term = await tx.curriculumMapTerm.findUniqueOrThrow({
      where: { mapId_number: { mapId: map.id, number: termNumber } },
    });
    const latestPosition = await tx.curriculumMapCourse.aggregate({
      where: { mapId: map.id, termId: term.id },
      _max: { position: true },
    });
    const position = (latestPosition._max.position ?? -1) + 1;
    await tx.curriculumMapCourse.upsert({
      where: { mapId_courseId: { mapId: map.id, courseId: course.id } },
      create: { mapId: map.id, termId: term.id, courseId: course.id, position },
      update: { termId: term.id, position },
    });
    return { mapId: map.id, courseId: course.id };
  });
  const file = form.get("file");
  if (file instanceof File && file.size > 0) {
    if (!isAllowedCourseFile(file))
      throw new Error("Adjunta un archivo PDF, Word o Excel.");
    await storeCourseAttachment({
      institutionId: program.institutionId,
      courseId: createdCourse.courseId,
      courseCode: code,
      userId,
      file,
    });
  }
  revalidatePath("/curricia");
}

export async function removeCurricularCourse(form: FormData) {
  const userId = await requireCurriciaUser();
  const programId = Number(text(form, "programId"));
  const mapId = Number(text(form, "mapId"));
  const mapCourseId = Number(text(form, "courseId"));
  if (!programId || !mapId || !mapCourseId)
    throw new Error("No se pudo identificar el curso.");
  const program = await requireProgramScope(
    userId,
    programId,
    "curricular.edit",
  );
  const mapCourse = await prisma.curriculumMapCourse.findFirst({
    where: {
      id: mapCourseId,
      mapId,
      map: { programId, institutionId: program.institutionId },
      course: { institutionId: program.institutionId },
    },
    select: { id: true, courseId: true },
  });
  if (!mapCourse)
    throw new Error("El curso no pertenece a la malla seleccionada.");
  const documents = await prisma.courseCurricularDocument.count({
    where: { programId, courseId: mapCourse.courseId },
  });
  if (documents > 0)
    throw new Error(
      "No se puede eliminar un curso que ya tiene documentos curriculares.",
    );
  await prisma.$transaction(async (tx) => {
    await tx.curriculumPrerequisite.deleteMany({
      where: {
        mapId,
        OR: [
          { prerequisiteCourseId: mapCourse.id },
          { dependentCourseId: mapCourse.id },
        ],
      },
    });
    await tx.curriculumMapCourse.delete({ where: { id: mapCourse.id } });
    const remainingInProgram = await tx.curriculumMapCourse.count({
      where: { courseId: mapCourse.courseId, map: { programId } },
    });
    if (remainingInProgram === 0)
      await tx.programCourseCatalogLink.deleteMany({
        where: { programId, courseId: mapCourse.courseId },
      });
    const remainingLinks = await tx.programCourseCatalogLink.count({
      where: { courseId: mapCourse.courseId },
    });
    if (remainingLinks === 0)
      await tx.academicCourseCatalog.delete({
        where: { id: mapCourse.courseId },
      });
  });
  revalidatePath("/curricia");
}

export async function addPrerequisite(form: FormData) {
  const userId = await requireCurriciaUser();
  const programId = Number(text(form, "programId"));
  const mapId = Number(text(form, "mapId"));
  const prerequisiteCourseIds = [
    ...new Set(
      form
        .getAll("prerequisiteCourseId")
        .map((value) => Number(value))
        .filter((value) => Number.isInteger(value) && value > 0),
    ),
  ];
  const dependentCourseId = Number(text(form, "dependentCourseId"));
  const dependencyType =
    text(form, "dependencyType") === "COREQUISITE"
      ? "COREQUISITE"
      : "PREREQUISITE";
  if (
    !Number.isInteger(programId) ||
    !Number.isInteger(mapId) ||
    !Number.isInteger(dependentCourseId)
  )
    throw new Error("Relación de prerrequisito inválida.");
  await requireProgramScope(userId, programId, "curricular.edit");
  const map = await prisma.curriculumMap.findFirst({
    where: { id: mapId, programId },
    select: { id: true },
  });
  if (!map) throw new Error("La malla no pertenece al programa seleccionado.");
  const courses = await prisma.curriculumMapCourse.findMany({
    where: { mapId },
    select: { id: true },
  });
  const ids = new Set(courses.map((course) => course.id));
  const edges = await prisma.curriculumPrerequisite.findMany({
    where: { mapId, dependencyType: "PREREQUISITE" },
    select: { prerequisiteCourseId: true, dependentCourseId: true },
  });
  if (
    !ids.has(dependentCourseId) ||
    prerequisiteCourseIds.some(
      (courseId) => !ids.has(courseId) || courseId === dependentCourseId,
    )
  )
    throw new Error(
      "Selecciona cursos válidos y diferentes al curso dependiente.",
    );
  const nextEdges = edges.filter(
    (edge) =>
      edge.dependentCourseId !== dependentCourseId ||
      prerequisiteCourseIds.includes(edge.prerequisiteCourseId),
  );
  for (const prerequisiteCourseId of prerequisiteCourseIds) {
    if (
      !nextEdges.some(
        (edge) =>
          edge.prerequisiteCourseId === prerequisiteCourseId &&
          edge.dependentCourseId === dependentCourseId,
      )
    ) {
      validateDependencyEdge(
        ids,
        nextEdges,
        prerequisiteCourseId,
        dependentCourseId,
        dependencyType,
      );
      nextEdges.push({ prerequisiteCourseId, dependentCourseId });
    }
  }
  await prisma.$transaction(async (tx) => {
    await tx.curriculumPrerequisite.deleteMany({
      where: { mapId, dependentCourseId, dependencyType: "PREREQUISITE" },
    });
    if (prerequisiteCourseIds.length)
      await tx.curriculumPrerequisite.createMany({
        data: prerequisiteCourseIds.map((prerequisiteCourseId) => ({
          mapId,
          prerequisiteCourseId,
          dependentCourseId,
          dependencyType,
        })),
      });
  });
  revalidatePath("/curricia");
}

export async function removePrerequisite(form: FormData) {
  const userId = await requireCurriciaUser();
  const programId = Number(text(form, "programId"));
  const mapId = Number(text(form, "mapId"));
  const relationId = Number(text(form, "relationId"));
  await requireProgramScope(userId, programId, "curricular.edit");
  await prisma.curriculumPrerequisite.deleteMany({
    where: { id: relationId, mapId, map: { programId } },
  });
  revalidatePath("/curricia");
}

export async function moveCurricularCourse(form: FormData) {
  const userId = await requireCurriciaUser();
  const programId = Number(text(form, "programId"));
  const mapId = Number(text(form, "mapId"));
  const courseId = Number(text(form, "courseId"));
  const termNumber = Number(text(form, "termNumber"));
  const posXValue = text(form, "posX");
  const posYValue = text(form, "posY");
  const posX = posXValue ? Number(posXValue) : null;
  const posY = posYValue ? Number(posYValue) : null;
  if (
    !Number.isInteger(programId) ||
    !Number.isInteger(mapId) ||
    !Number.isInteger(courseId) ||
    !Number.isInteger(termNumber) ||
    termNumber < 1 ||
    (posX !== null && !Number.isFinite(posX)) ||
    (posY !== null && !Number.isFinite(posY))
  )
    throw new Error("Movimiento de curso inválido.");
  await requireProgramScope(userId, programId, "curricular.edit");
  const config = await prisma.programCurricularConfiguration.findUnique({
    where: { programId },
    select: { periodCount: true, periodLabel: true, periodDurationWeeks: true },
  });
  if (!config || termNumber > config.periodCount)
    throw new Error("El período destino no existe.");
  const target = await prisma.curriculumMapTerm.findUnique({
    where: { mapId_number: { mapId, number: termNumber } },
  });
  if (!target) throw new Error("La columna destino no pertenece a la malla.");
  const course = await prisma.curriculumMapCourse.findFirst({
    where: { id: courseId, mapId },
  });
  if (!course) throw new Error("El curso no pertenece a la malla.");
  const latestPosition = await prisma.curriculumMapCourse.aggregate({
    where: { mapId, termId: target.id, id: { not: courseId } },
    _max: { position: true },
  });
  const position = (latestPosition._max.position ?? -1) + 1;
  await prisma.curriculumMapCourse.update({
    where: { id: courseId },
    data: {
      termId: target.id,
      position,
      ...(posX !== null && posY !== null ? { posX, posY } : {}),
    },
  });
  revalidatePath("/curricia");
}

export async function updateCurricularCourse(form: FormData) {
  const userId = await requireCurriciaUser();
  const programId = Number(text(form, "programId"));
  const mapId = Number(text(form, "mapId"));
  const mapCourseId = Number(text(form, "courseId"));
  const termNumber = Number(text(form, "termNumber"));
  const name = text(form, "name");
  const code = text(form, "code") || null;
  const abbreviation = text(form, "abbreviation") || null;
  const credits = Number(text(form, "credits"));
  if (
    !Number.isInteger(programId) ||
    !Number.isInteger(mapId) ||
    !Number.isInteger(mapCourseId) ||
    !Number.isInteger(termNumber) ||
    termNumber < 1 ||
    !name ||
    !Number.isInteger(credits) ||
    credits < 1 ||
    credits > 30
  ) {
    throw new Error("Completa el nombre y los créditos válidos del curso.");
  }
  const program = await requireProgramScope(
    userId,
    programId,
    "curricular.edit",
  );
  const configuration = await prisma.programCurricularConfiguration.findUnique({
    where: { programId },
    select: { periodCount: true },
  });
  if (!configuration || termNumber > configuration.periodCount)
    throw new Error(
      "El período destino no existe en la configuración del programa.",
    );
  const mapCourse = await prisma.curriculumMapCourse.findFirst({
    where: {
      id: mapCourseId,
      mapId,
      map: { programId, institutionId: program.institutionId },
      course: { institutionId: program.institutionId },
    },
    select: { courseId: true },
  });
  if (!mapCourse)
    throw new Error("El curso no pertenece a la malla seleccionada.");
  if (code) {
    const duplicate = await prisma.academicCourseCatalog.findFirst({
      where: {
        institutionId: program.institutionId,
        code,
        id: { not: mapCourse.courseId },
      },
      select: { id: true },
    });
    if (duplicate)
      throw new Error("Ya existe otro curso con ese código en la IES.");
  }
  const target = await prisma.curriculumMapTerm.findUnique({
    where: { mapId_number: { mapId, number: termNumber } },
  });
  if (!target) throw new Error("El período destino no pertenece a la malla.");
  const position = await prisma.curriculumMapCourse.count({
    where: { mapId, termId: target.id, id: { not: mapCourseId } },
  });
  await prisma.$transaction([
    prisma.academicCourseCatalog.update({
      where: { id: mapCourse.courseId },
      data: { name, code, abbreviation, credits },
    }),
    prisma.curriculumMapCourse.update({
      where: { id: mapCourseId },
      data: { termId: target.id, position },
    }),
  ]);
  const file = form.get("file");
  if (file instanceof File && file.size > 0) {
    if (!isAllowedCourseFile(file))
      throw new Error("Adjunta un archivo PDF, Word o Excel.");
    await storeCourseAttachment({
      institutionId: program.institutionId,
      courseId: mapCourse.courseId,
      courseCode: code,
      userId,
      file,
    });
  }
  revalidatePath("/curricia", "layout");
}

export async function uploadCourseDocument(form: FormData) {
  const userId = await requireCurriciaUser();
  const programId = Number(text(form, "programId"));
  const mapId = Number(text(form, "mapId"));
  const mapCourseId = Number(text(form, "courseId"));
  const file = form.get("file");
  if (
    !Number.isInteger(programId) ||
    !Number.isInteger(mapId) ||
    !Number.isInteger(mapCourseId) ||
    !(file instanceof File) ||
    file.size < 1
  )
    throw new Error("Selecciona un documento del curso.");
  if (!isAllowedCourseFile(file))
    throw new Error("Adjunta un archivo PDF, Word o Excel.");
  const program = await requireProgramScope(
    userId,
    programId,
    "curricular.edit",
  );
  const mapCourse = await prisma.curriculumMapCourse.findFirst({
    where: {
      id: mapCourseId,
      mapId,
      map: { programId, institutionId: program.institutionId },
      course: { institutionId: program.institutionId },
    },
    select: { courseId: true, course: { select: { code: true } } },
  });
  if (!mapCourse)
    throw new Error("El curso no pertenece a la malla seleccionada.");
  const attachment = await storeCourseAttachment({
    institutionId: program.institutionId,
    courseId: mapCourse.courseId,
    courseCode: mapCourse.course.code,
    userId,
    file,
  });
  revalidatePath("/curricia", "layout");
  return attachment;
}

export async function publishCurriculumMap(form: FormData) {
  const userId = await requireCurriciaUser();
  const programId = Number(text(form, "programId"));
  const mapId = Number(text(form, "mapId"));
  const program = await requireProgramScope(
    userId,
    programId,
    "curricular.publish",
  );
  const map = await prisma.curriculumMap.findFirst({
    where: {
      id: mapId,
      programId,
      institutionId: program.institutionId,
      status: "DRAFT",
    },
    include: {
      terms: true,
      courses: { include: { course: true } },
      prerequisites: true,
    },
  });
  if (!map)
    throw new Error("Solo se puede publicar una malla borrador del programa.");
  const snapshot = {
    version: map.version,
    terms: map.terms.map(({ id, number, label, durationWeeks }) => ({
      id,
      number,
      label,
      durationWeeks,
    })),
    courses: map.courses.map(
      ({ id, termId, courseId, type, area, position, posX, posY, course }) => ({
        id,
        termId,
        courseId,
        type,
        area,
        position,
        posX,
        posY,
        code: course.code,
        name: course.name,
        credits: course.credits,
      }),
    ),
    prerequisites: map.prerequisites.map(
      ({ id, prerequisiteCourseId, dependentCourseId }) => ({
        id,
        prerequisiteCourseId,
        dependentCourseId,
      }),
    ),
  };
  await prisma.$transaction(async (tx) => {
    await tx.curriculumMap.updateMany({
      where: { programId, status: "CURRENT" },
      data: { status: "OBSOLETE" },
    });
    await tx.curriculumMap.update({
      where: { id: mapId },
      data: { status: "CURRENT", snapshot },
    });
  });
  revalidatePath("/curricia");
}

export async function createCurriculumMapVersion(form: FormData) {
  const userId = await requireCurriciaUser();
  const programId = Number(text(form, "programId"));
  const sourceMapId = Number(text(form, "mapId"));
  const program = await requireProgramScope(
    userId,
    programId,
    "curricular.edit",
  );
  const source = await prisma.curriculumMap.findFirst({
    where: {
      id: sourceMapId,
      programId,
      institutionId: program.institutionId,
      status: "CURRENT",
    },
    include: { terms: true, courses: true, prerequisites: true },
  });
  if (!source)
    throw new Error(
      "Solo se puede crear una versión a partir de una malla publicada vigente.",
    );
  await prisma.$transaction(async (tx) => {
    const latest = await tx.curriculumMap.aggregate({
      where: { programId },
      _max: { version: true },
    });
    const copy = await tx.curriculumMap.create({
      data: {
        institutionId: program.institutionId,
        programId,
        version: (latest._max.version ?? 0) + 1,
        status: "DRAFT",
        createdById: userId,
      },
    });
    const termIds = new Map<number, number>();
    for (const term of source.terms) {
      const created = await tx.curriculumMapTerm.create({
        data: {
          mapId: copy.id,
          number: term.number,
          label: term.label,
          durationWeeks: term.durationWeeks,
        },
      });
      termIds.set(term.id, created.id);
    }
    const courseIds = new Map<number, number>();
    for (const course of source.courses) {
      const created = await tx.curriculumMapCourse.create({
        data: {
          mapId: copy.id,
          termId: termIds.get(course.termId)!,
          courseId: course.courseId,
          type: course.type,
          area: course.area,
          position: course.position,
          posX: course.posX,
          posY: course.posY,
        },
      });
      courseIds.set(course.id, created.id);
    }
    await tx.curriculumPrerequisite.createMany({
      data: source.prerequisites.map((relation) => ({
        mapId: copy.id,
        prerequisiteCourseId: courseIds.get(relation.prerequisiteCourseId)!,
        dependentCourseId: courseIds.get(relation.dependentCourseId)!,
      })),
    });
  });
  revalidatePath("/curricia");
}
