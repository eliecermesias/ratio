import { prisma } from "../prisma.ts";
import {
  authorizeInstitutionalAction,
  resolveInstitutionalContext,
} from "../institutional-authorization.ts";
import { isPlatformOperator } from "../catalog/access.ts";
import {
  assertOutsideAvailabilityException,
  findCompatibleScheduleSlots,
  previewWeeklySchedule,
  type AvailabilityException,
  type WeeklyAvailabilityRule,
} from "./scheduling-policy.ts";

type ScheduleInput = {
  scheduleId?: number | null;
  institutionId: number;
  programId: number;
  courseId: number;
  academicPeriodId: number;
  teachingAssignmentId?: number | null;
  teacherId?: number | null;
  groupCode?: string | null;
  dayOfWeek: number;
  startMinute: number;
  endMinute: number;
  recurrenceStartsOn: string;
  recurrenceEndsOn: string;
  timeZone: string;
  modality: string;
  locationLabel?: string | null;
  sessionLink?: string | null;
  resourceLabel?: string | null;
  spaceId?: number | null;
};

export async function canManagePlaneaIAScheduling(input: {
  actorId: number;
  institutionId: number;
  programId: number;
  facultyId?: number | null;
}) {
  if (await isPlatformOperator(input.actorId)) return true;
  try {
    await resolveInstitutionalContext(input.actorId, input.institutionId);
    const [direct, profiles] = await Promise.all([
      prisma.responsibilityAssignment.findMany({
        where: {
          userId: input.actorId,
          institutionId: input.institutionId,
          status: "ACTIVE",
          responsibility: {
            isActive: true,
            permissionLinks: {
              some: { permission: { code: "teaching.assign" } },
            },
          },
        },
        select: {
          scopeType: true,
          scopeId: true,
          startsAt: true,
          endsAt: true,
        },
      }),
      prisma.userSecurityProfileAssignment.findMany({
        where: {
          userId: input.actorId,
          institutionId: input.institutionId,
          status: "ACTIVE",
          profile: {
            type: "INSTITUTIONAL",
            status: "ACTIVE",
            responsibilities: {
              some: {
                responsibility: {
                  isActive: true,
                  permissionLinks: {
                    some: { permission: { code: "teaching.assign" } },
                  },
                },
              },
            },
          },
        },
        select: {
          scopeType: true,
          scopeId: true,
          startsAt: true,
          endsAt: true,
        },
      }),
    ]);
    const now = new Date();
    const inScope = (scopeType: string | null, scopeId: number | null) =>
      scopeType === "INSTITUTION" ||
      scopeType === null ||
      (scopeType === "PROGRAM" && scopeId === input.programId) ||
      (scopeType === "FACULTY" &&
        input.facultyId !== null &&
        input.facultyId !== undefined &&
        scopeId === input.facultyId);
    const active = (startsAt: Date | null, endsAt: Date | null) =>
      (!startsAt || startsAt <= now) && (!endsAt || endsAt >= now);
    return [...direct, ...profiles].some(
      (assignment) =>
        active(assignment.startsAt, assignment.endsAt) &&
        inScope(assignment.scopeType, assignment.scopeId),
    );
  } catch {
    return false;
  }
}

function dateOnly(value: string) {
  return new Date(`${value}T00:00:00.000Z`);
}

function atMinute(date: string, minute: number) {
  const result = new Date(`${date}T00:00:00.000Z`);
  result.setUTCMinutes(minute);
  return result;
}

export async function findPlaneaIAScheduleCandidates(input: {
  actorId: number;
  institutionId: number;
  teacherId: number;
  programId: number;
  courseId: number;
  academicPeriodId: number;
  groupCode?: string | null;
  startDate: string;
  endDate: string;
  durationMinutes: number;
  locationLabel?: string | null;
  resourceLabel?: string | null;
  spaceId?: number | null;
  excludeScheduleId?: number | null;
}) {
  await authorizeInstitutionalAction(input.actorId, "teaching.assign", {
    institutionId: input.institutionId,
    programId: input.programId,
    courseId: input.courseId,
  });
  const publishedMap = await prisma.curriculumMap.findFirst({
    where: {
      institutionId: input.institutionId,
      programId: input.programId,
      status: "CURRENT",
      courses: { some: { courseId: input.courseId } },
    },
    select: { id: true },
  });
  if (!publishedMap)
    throw new Error("El curso debe pertenecer a la malla publicada vigente.");
  const [rules, exceptions, schedules] = await Promise.all([
    prisma.planeaIATeacherAvailabilityRule.findMany({
      where: {
        institutionId: input.institutionId,
        teacherId: input.teacherId,
        academicPeriodId: input.academicPeriodId,
        status: "ACTIVE",
        startsOn: { lte: dateOnly(input.endDate) },
        endsOn: { gte: dateOnly(input.startDate) },
      },
    }),
    prisma.planeaIAAvailabilityException.findMany({
      where: {
        institutionId: input.institutionId,
        teacherId: input.teacherId,
        academicPeriodId: input.academicPeriodId,
        exceptionDate: {
          gte: dateOnly(input.startDate),
          lte: dateOnly(input.endDate),
        },
      },
      select: { exceptionDate: true, kind: true },
    }),
    prisma.planeaIASchedule.findMany({
      where: {
        institutionId: input.institutionId,
        academicPeriodId: input.academicPeriodId,
        status: { in: ["DRAFT", "PUBLISHED"] },
        ...(input.excludeScheduleId
          ? { id: { not: input.excludeScheduleId } }
          : {}),
        recurrenceStartsOn: { lte: dateOnly(input.endDate) },
        recurrenceEndsOn: { gte: dateOnly(input.startDate) },
      },
      select: {
        id: true,
        teacherId: true,
        programId: true,
        courseId: true,
        groupCode: true,
        dayOfWeek: true,
        startMinute: true,
        endMinute: true,
        locationLabel: true,
        resourceLabel: true,
        spaceId: true,
      },
    }),
  ]);
  const weeklyRules: WeeklyAvailabilityRule[] = rules.map((rule) => ({
    dayOfWeek: rule.dayOfWeek,
    startMinute: rule.startMinute,
    endMinute: rule.endMinute,
    startsOn: rule.startsOn.toISOString().slice(0, 10),
    endsOn: rule.endsOn.toISOString().slice(0, 10),
    timeZone: rule.timeZone,
  }));
  const normalizedExceptions: AvailabilityException[] = exceptions.map(
    (exception) => ({
      exceptionDate: exception.exceptionDate.toISOString().slice(0, 10),
      kind: exception.kind,
    }),
  );
  return findCompatibleScheduleSlots({
    teacherId: input.teacherId,
    programId: input.programId,
    courseId: input.courseId,
    spaceId: input.spaceId,
    groupCode: input.groupCode,
    startDate: input.startDate,
    endDate: input.endDate,
    durationMinutes: input.durationMinutes,
    locationLabel: input.locationLabel,
    resourceLabel: input.resourceLabel,
    rules: weeklyRules,
    exceptions: normalizedExceptions,
    existingSchedules: schedules,
  });
}

export async function assignPlaneaIASchedule(
  input: ScheduleInput & {
    actorId: number;
    allowOutsideAvailability?: boolean;
    exceptionReason?: string;
    exceptionEvidence?: string;
  },
) {
  await authorizeInstitutionalAction(input.actorId, "teaching.assign", {
    institutionId: input.institutionId,
    programId: input.programId,
    courseId: input.courseId,
  });
  const publishedMap = await prisma.curriculumMap.findFirst({
    where: {
      institutionId: input.institutionId,
      programId: input.programId,
      status: "CURRENT",
      courses: { some: { courseId: input.courseId } },
    },
    select: { id: true },
  });
  if (!publishedMap)
    throw new Error("El curso debe pertenecer a la malla publicada vigente.");
  if (input.allowOutsideAvailability)
    assertOutsideAvailabilityException(
      input.exceptionReason ?? "",
      input.exceptionEvidence ?? "",
    );
  else if (input.teacherId) {
    const candidates = await findPlaneaIAScheduleCandidates({
      actorId: input.actorId,
      institutionId: input.institutionId,
      teacherId: input.teacherId,
      programId: input.programId,
      courseId: input.courseId,
      academicPeriodId: input.academicPeriodId,
      groupCode: input.groupCode,
      startDate: input.recurrenceStartsOn,
      endDate: input.recurrenceEndsOn,
      durationMinutes: input.endMinute - input.startMinute,
      locationLabel: input.locationLabel,
      resourceLabel: input.resourceLabel,
      spaceId: input.spaceId,
      excludeScheduleId: input.scheduleId,
    });
    if (
      !candidates.some(
        (candidate) =>
          candidate.occurrenceDate >= input.recurrenceStartsOn &&
          candidate.dayOfWeek === input.dayOfWeek &&
          candidate.startMinute === input.startMinute &&
          candidate.endMinute === input.endMinute,
      )
    )
      throw new Error(
        "La franja no está disponible o entra en conflicto con otro horario.",
      );
  }
  return prisma.$transaction(async (tx) => {
    const [program, course, period, space, existing] = await Promise.all([
      tx.academicProgramCatalogEntry.findFirst({
        where: {
          id: input.programId,
          institutionId: input.institutionId,
          isEnabled: true,
          officialStatus: "ACTIVE",
        },
        select: { id: true },
      }),
      tx.academicCourseCatalog.findFirst({
        where: {
          id: input.courseId,
          institutionId: input.institutionId,
          isEnabled: true,
        },
        select: { id: true },
      }),
      tx.academicPeriod.findFirst({
        where: {
          id: input.academicPeriodId,
          institutionId: input.institutionId,
          status: { not: "ARCHIVED" },
        },
        select: { id: true },
      }),
      input.spaceId
        ? tx.planeaIASpace.findFirst({
            where: {
              id: input.spaceId,
              institutionId: input.institutionId,
              status: "ACTIVE",
            },
            select: { id: true, name: true },
          })
        : null,
      input.scheduleId
        ? tx.planeaIASchedule.findFirst({
            where: {
              id: input.scheduleId,
              institutionId: input.institutionId,
              academicPeriodId: input.academicPeriodId,
              status: { in: ["DRAFT", "PUBLISHED"] },
            },
            select: { id: true, status: true },
          })
        : null,
    ]);
    if (
      !program ||
      !course ||
      !period ||
      (input.spaceId && !space) ||
      (input.scheduleId && !existing)
    )
      throw new Error(
        "El horario combina recursos académicos de contextos diferentes.",
      );
    const concurrentSchedules = await tx.planeaIASchedule.findMany({
      where: {
        institutionId: input.institutionId,
        academicPeriodId: input.academicPeriodId,
        status: { in: ["DRAFT", "PUBLISHED"] },
        recurrenceStartsOn: { lte: dateOnly(input.recurrenceEndsOn) },
        recurrenceEndsOn: { gte: dateOnly(input.recurrenceStartsOn) },
        ...(input.scheduleId ? { id: { not: input.scheduleId } } : {}),
      },
      select: {
        id: true,
        teacherId: true,
        programId: true,
        courseId: true,
        groupCode: true,
        dayOfWeek: true,
        startMinute: true,
        endMinute: true,
        locationLabel: true,
        resourceLabel: true,
        spaceId: true,
      },
    });
    const hasConflict = concurrentSchedules.some(
      (schedule) =>
        schedule.dayOfWeek === input.dayOfWeek &&
        input.startMinute < schedule.endMinute &&
        input.endMinute > schedule.startMinute &&
        !(
          input.programId !== schedule.programId &&
          input.courseId === schedule.courseId &&
          Boolean(input.teacherId && schedule.teacherId === input.teacherId)
        ) &&
        (Boolean(input.teacherId && schedule.teacherId === input.teacherId) ||
          Boolean(input.groupCode && schedule.groupCode === input.groupCode) ||
          Boolean(input.spaceId && schedule.spaceId === input.spaceId) ||
          Boolean(
            input.locationLabel &&
            schedule.locationLabel === input.locationLabel,
          ) ||
          Boolean(
            input.resourceLabel &&
            schedule.resourceLabel === input.resourceLabel,
          )),
    );
    if (hasConflict)
      throw new Error(
        "La franja entró en conflicto mientras se asignaba; consulta nuevas alternativas.",
      );
    const scheduleData = {
      institutionId: input.institutionId,
      programId: input.programId,
      courseId: input.courseId,
      academicPeriodId: input.academicPeriodId,
      teachingAssignmentId: input.teachingAssignmentId ?? null,
      teacherId: input.teacherId ?? null,
      groupCode: input.groupCode?.trim() || null,
      dayOfWeek: input.dayOfWeek,
      startMinute: input.startMinute,
      endMinute: input.endMinute,
      recurrenceStartsOn: dateOnly(input.recurrenceStartsOn),
      recurrenceEndsOn: dateOnly(input.recurrenceEndsOn),
      timeZone: input.timeZone,
      modality: input.modality.trim(),
      locationLabel: input.locationLabel?.trim() || space?.name || null,
      sessionLink: input.sessionLink?.trim() || null,
      resourceLabel: input.resourceLabel?.trim() || null,
      spaceId: input.spaceId ?? null,
      exceptionReason: input.allowOutsideAvailability
        ? input.exceptionReason!.trim()
        : null,
      exceptionEvidence: input.allowOutsideAvailability
        ? input.exceptionEvidence!.trim()
        : null,
      assignedById: input.actorId,
    };
    const schedule = input.scheduleId
      ? await tx.planeaIASchedule.update({
          where: { id: input.scheduleId },
          data: { ...scheduleData, status: existing!.status },
        })
      : await tx.planeaIASchedule.create({ data: scheduleData });
    if (input.scheduleId)
      await tx.planeaIAScheduleOccurrence.deleteMany({
        where: { scheduleId: input.scheduleId },
      });
    const occurrences = previewWeeklySchedule({
      dayOfWeek: input.dayOfWeek,
      startMinute: input.startMinute,
      endMinute: input.endMinute,
      startsOn: input.recurrenceStartsOn,
      endsOn: input.recurrenceEndsOn,
      timeZone: input.timeZone,
    }).map((occurrence) => ({
      institutionId: input.institutionId,
      scheduleId: schedule.id,
      occurrenceDate: dateOnly(occurrence.occurrenceDate),
      startsAt: atMinute(occurrence.occurrenceDate, occurrence.startMinute),
      endsAt: atMinute(occurrence.occurrenceDate, occurrence.endMinute),
      status: "SCHEDULED" as const,
    }));
    await tx.planeaIAScheduleOccurrence.createMany({ data: occurrences });
    await tx.auditEvent.create({
      data: {
        actorId: input.actorId,
        institutionId: input.institutionId,
        action: input.scheduleId
          ? "PLANEAIA_SCHEDULE_UPDATED"
          : input.allowOutsideAvailability
            ? "PLANEAIA_SCHEDULE_EXCEPTION_ASSIGNED"
            : "PLANEAIA_SCHEDULE_ASSIGNED",
        resourceType: "PlaneaIASchedule",
        resourceId: String(schedule.id),
        result: "SUCCESS",
        changes: {
          programId: input.programId,
          courseId: input.courseId,
          academicPeriodId: input.academicPeriodId,
          teacherId: input.teacherId,
          groupCode: input.groupCode ?? null,
          occurrenceCount: occurrences.length,
          status: schedule.status,
          updatedSchedule: Boolean(input.scheduleId),
          outsideAvailability: Boolean(input.allowOutsideAvailability),
          exceptionEvidenceCaptured: Boolean(input.allowOutsideAvailability),
        },
      },
    });
    return schedule;
  });
}

export async function publishPlaneaIASchedule(input: {
  actorId: number;
  scheduleId: number;
}) {
  const schedule = await prisma.planeaIASchedule.findUnique({
    where: { id: input.scheduleId },
    select: {
      id: true,
      institutionId: true,
      programId: true,
      courseId: true,
      status: true,
    },
  });
  if (!schedule) throw new Error("El horario no existe.");
  await authorizeInstitutionalAction(input.actorId, "teaching.assign", {
    institutionId: schedule.institutionId,
    programId: schedule.programId,
    courseId: schedule.courseId,
  });
  if (schedule.status !== "DRAFT")
    throw new Error("Solo se puede publicar un horario en borrador.");
  return prisma.$transaction(async (tx) => {
    const updated = await tx.planeaIASchedule.update({
      where: { id: input.scheduleId, status: "DRAFT" },
      data: { status: "PUBLISHED", publishedAt: new Date() },
    });
    await tx.auditEvent.create({
      data: {
        actorId: input.actorId,
        institutionId: updated.institutionId,
        action: "PLANEAIA_SCHEDULE_PUBLISHED",
        resourceType: "PlaneaIASchedule",
        resourceId: String(updated.id),
        result: "SUCCESS",
        changes: { programId: updated.programId, courseId: updated.courseId },
      },
    });
    return updated;
  });
}

export async function cancelPlaneaIASchedule(input: {
  actorId: number;
  scheduleId: number;
}) {
  const schedule = await prisma.planeaIASchedule.findUnique({
    where: { id: input.scheduleId },
    select: {
      id: true,
      institutionId: true,
      programId: true,
      courseId: true,
      status: true,
    },
  });
  if (!schedule) throw new Error("La planificación no existe.");
  await authorizeInstitutionalAction(input.actorId, "teaching.assign", {
    institutionId: schedule.institutionId,
    programId: schedule.programId,
    courseId: schedule.courseId,
  });
  if (schedule.status === "CANCELLED")
    throw new Error("La planificación ya fue eliminada.");
  return prisma.$transaction(async (tx) => {
    const cancelled = await tx.planeaIASchedule.update({
      where: { id: input.scheduleId },
      data: { status: "CANCELLED" },
    });
    await tx.planeaIAScheduleOccurrence.deleteMany({
      where: { scheduleId: input.scheduleId },
    });
    await tx.auditEvent.create({
      data: {
        actorId: input.actorId,
        institutionId: schedule.institutionId,
        action: "PLANEAIA_SCHEDULE_CANCELLED",
        resourceType: "PlaneaIASchedule",
        resourceId: String(input.scheduleId),
        result: "SUCCESS",
        changes: { programId: schedule.programId, courseId: schedule.courseId },
      },
    });
    return cancelled;
  });
}
