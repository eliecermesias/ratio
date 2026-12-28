import { resolveInstitutionalContext } from "../institutional-authorization.ts";
import { prisma } from "../prisma.ts";
import { toPlaneaIASyllabiaContractV2 } from "../syllabia/contract.ts";
import { selectPublishedAgendaItems } from "./agenda-policy.ts";

export async function getPublishedPlaneaIAAgenda(input: {
  userId: number;
  institutionId: number;
  programId: number;
  courseId: number;
  academicPeriodId: number;
  requireAssignment?: boolean;
}) {
  await resolveInstitutionalContext(input.userId, input.institutionId);
  const assignment = await prisma.teachingAssignment.findFirst({
    where: {
      userId: input.userId,
      institutionId: input.institutionId,
      programId: input.programId,
      courseId: input.courseId,
      academicPeriodId: input.academicPeriodId,
      status: "ACTIVE",
      startsAt: { lte: new Date() },
      OR: [{ endsAt: null }, { endsAt: { gte: new Date() } }],
    },
    select: { id: true, groupCode: true },
  });
  if (!assignment && input.requireAssignment !== false)
    throw new Error(
      "No tienes una asignación docente vigente para este curso y período.",
    );
  const publishedMap = await prisma.curriculumMap.findFirst({
    where: {
      institutionId: input.institutionId,
      programId: input.programId,
      status: "CURRENT",
    },
    orderBy: { version: "desc" },
    select: { id: true, version: true },
  });
  if (!publishedMap)
    throw new Error(
      "No hay una malla curricular publicada para este programa.",
    );
  const definition = await prisma.syllabiaCourseDefinition.findFirst({
    where: {
      institutionId: input.institutionId,
      programId: input.programId,
      courseId: input.courseId,
      status: { in: ["DRAFT", "PUBLISHED"] },
    },
    orderBy: { version: "desc" },
    include: {
      references: { include: { reference: true } },
      activities: {
        orderBy: { position: "asc" },
        include: {
          activityType: true,
          references: { include: { reference: true } },
        },
      },
    },
  });
  if (!definition)
    throw new Error("El curso no tiene una definición publicada de SyllabIA.");
  if (
    definition.sourceMapId !== publishedMap.id ||
    definition.sourceMapVersion !== publishedMap.version
  )
    throw new Error(
      "La definición publicada de SyllabIA no corresponde a la malla curricular publicada vigente.",
    );
  const contract = toPlaneaIASyllabiaContractV2({
    contractVersion: "syllabia-course-definition.v1",
    definition: {
      ...definition,
      source: {
        mapId: definition.sourceMapId,
        mapVersion: definition.sourceMapVersion,
        documentId: definition.sourceDocumentId,
        documentVersion: definition.sourceDocumentVersion,
        outdated: definition.sourceOutdated,
      },
      references: definition.references.map((item) => ({
        id: item.referenceId,
        type: item.reference.type,
        code: item.reference.code,
        title: item.reference.title,
        titleEnglish: item.reference.titleEnglish,
        relationLabel: item.relationLabel,
        scopeLabel: item.reference.scopeLabel,
        origin: item.reference.origin,
        scope: item.reference.scope,
        version: item.reference.version,
        status: item.reference.status,
        immutable: item.reference.immutable,
        framework: null,
        relationships: [],
      })),
      activities: definition.activities.map((activity) => ({
        id: activity.id,
        name: activity.name,
        description: activity.description,
        modality: activity.modality,
        dedicationMinutes: activity.dedicationMinutes,
        position: activity.position,
        status: activity.status,
        activityType: {
          id: activity.activityType.id,
          baseCode: activity.activityType.baseCode,
          label: activity.activityType.label,
          version: activity.activityType.version,
        },
        references: activity.references.map((reference) => ({
          id: reference.referenceId,
          type: reference.reference.type,
          code: reference.reference.code,
          title: reference.reference.title,
          relationType: "ALIGNS_WITH",
        })),
      })),
    },
  });
  return {
    assignmentId: assignment?.id ?? null,
    groupCode: assignment?.groupCode ?? null,
    definitionStatus:
      definition.status === "DRAFT"
        ? ("DRAFT" as const)
        : ("PUBLISHED" as const),
    agenda: contract,
  };
}

export async function createPlaneaIASessionPlan(input: {
  userId: number;
  institutionId: number;
  programId: number;
  courseId: number;
  academicPeriodId: number;
  sessionKey: string;
  groupCode?: string | null;
  sessionDate?: Date | null;
  durationMinutes?: number | null;
  selectedAgendaItemIds: string[];
  content?: Record<string, unknown>;
}) {
  const source = await getPublishedPlaneaIAAgenda({
    userId: input.userId,
    institutionId: input.institutionId,
    programId: input.programId,
    courseId: input.courseId,
    academicPeriodId: input.academicPeriodId,
    requireAssignment: false,
  });
  if (
    input.groupCode !== undefined &&
    source.groupCode !== null &&
    input.groupCode !== source.groupCode
  )
    throw new Error(
      "El grupo del plan no coincide con la asignación docente vigente.",
    );
  const selected = selectPublishedAgendaItems(
    source.agenda.agenda.items,
    input.selectedAgendaItemIds,
  );
  const definitionId = source.agenda.definitionId;
  return prisma.$transaction(async (tx) => {
    const latest = await tx.planeaIASessionPlan.findFirst({
      where: {
        institutionId: input.institutionId,
        sessionKey: input.sessionKey,
      },
      orderBy: { version: "desc" },
      select: { version: true },
    });
    const plan = await tx.planeaIASessionPlan.create({
      data: {
        institutionId: input.institutionId,
        programId: input.programId,
        courseId: input.courseId,
        academicPeriodId: input.academicPeriodId,
        teachingAssignmentId: source.assignmentId,
        syllabiaDefinitionId: definitionId,
        sessionKey: input.sessionKey,
        version: (latest?.version ?? 0) + 1,
        groupCode: input.groupCode ?? source.groupCode,
        sessionDate: input.sessionDate ?? null,
        durationMinutes: input.durationMinutes ?? null,
        content: (input.content ?? {}) as never,
        createdById: input.userId,
        agendaSelections: {
          create: selected.map((item, index) => ({
            institutionId: input.institutionId,
            agendaItemId: item.id,
            agendaItemPosition: item.position,
            agendaItemSnapshot: item as never,
            selectionOrder: index + 1,
          })),
        },
      },
      include: { agendaSelections: true },
    });
    await tx.auditEvent.create({
      data: {
        actorId: input.userId,
        institutionId: input.institutionId,
        action: "PLANEAIA_SESSION_PLAN_CREATED",
        resourceType: "PlaneaIASessionPlan",
        resourceId: String(plan.id),
        result: "SUCCESS",
        changes: {
          programId: input.programId,
          courseId: input.courseId,
          academicPeriodId: input.academicPeriodId,
          syllabiaDefinitionId: definitionId,
          syllabiaDefinitionVersion: source.agenda.version,
          selectedAgendaItemIds: selected.map((item) => item.id),
        },
      },
    });
    return plan;
  });
}
