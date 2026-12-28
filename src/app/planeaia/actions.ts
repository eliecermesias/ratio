"use server";

import { revalidatePath } from "next/cache";
import { isPlatformOperator, requireUser } from "@/lib/catalog/access";
import { prisma } from "@/lib/prisma";
import { authorizeInstitutionalAction } from "@/lib/institutional-authorization";
import {
  archivePlaneaIATeacherAvailability,
  createPlaneaIATeacherAvailability,
  deletePlaneaIATeacherAvailability,
  updatePlaneaIATeacherAvailability,
} from "@/lib/planeaia/availability-service";
import { createPlaneaIAResourceRequest } from "@/lib/planeaia/service";
import { listPlaneaIAAvailabilityAudience } from "@/lib/planeaia/availability-authorization";
import { createPlaneaIASessionPlan } from "@/lib/planeaia/agenda-service";
import {
  generatePlaneaIASessionPlanProposal,
  approvePlaneaIASessionPlan,
} from "@/lib/planeaia/session-plan-service";
import {
  archivePlaneaIAResource,
  archivePlaneaIASpace,
  createPlaneaIAResource,
  createPlaneaIASpace,
  updatePlaneaIAResource,
  updatePlaneaIASpace,
} from "@/lib/planeaia/inventory-service";
import {
  assignPlaneaIASchedule,
  cancelPlaneaIASchedule,
  findPlaneaIAScheduleCandidates,
  publishPlaneaIASchedule,
} from "@/lib/planeaia/schedule-service";
import type {
  PlaneaIAResourceCategory,
  PlaneaIATeacherDedicationType,
} from "@/generated/prisma/client";

function text(form: FormData, key: string) {
  return String(form.get(key) ?? "").trim();
}
function integer(form: FormData, key: string) {
  const value = Number(text(form, key));
  return Number.isInteger(value) ? value : null;
}
const shiftWindows: Record<string, { startMinute: number; endMinute: number }> =
  {
    morning: { startMinute: 360, endMinute: 780 },
    afternoon: { startMinute: 780, endMinute: 1080 },
    night: { startMinute: 1080, endMinute: 1320 },
  };
function parseDateInput(value: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!match) return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
  const [, day, month, year] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (
    date.getUTCFullYear() !== Number(year) ||
    date.getUTCMonth() !== Number(month) - 1 ||
    date.getUTCDate() !== Number(day)
  )
    return null;
  return `${year}-${month}-${day}`;
}

export async function saveTeacherAvailability(form: FormData) {
  const actorId = await requireUser();
  const context = await prisma.userActiveContext.findUnique({
    where: { userId: actorId },
    select: { activeInstitutionId: true },
  });
  if (!context)
    throw new Error(
      "Selecciona una IES activa antes de registrar disponibilidad.",
    );
  const academicPeriodId = integer(form, "academicPeriodId");
  const ruleId = integer(form, "ruleId");
  const teacherId = integer(form, "teacherId") ?? actorId;
  const rawDedicationType = text(form, "dedicationType") || "HC";
  if (!("TC MT HC".split(" ") as string[]).includes(rawDedicationType))
    throw new Error("Selecciona una dedicación docente válida.");
  const dedicationType = rawDedicationType as PlaneaIATeacherDedicationType;
  const dayOfWeek = integer(form, "dayOfWeek");
  const startTime = text(form, "startTime");
  const endTime = text(form, "endTime");
  const timeZone = text(form, "timeZone") || "America/Bogota";
  if (!academicPeriodId) throw new Error("Selecciona un período académico.");
  const period = await prisma.academicPeriod.findFirst({
    where: {
      id: academicPeriodId,
      institutionId: context.activeInstitutionId,
      status: { not: "ARCHIVED" },
    },
    select: { startsAt: true, endsAt: true },
  });
  if (!period)
    throw new Error("El período académico no pertenece a la IES activa.");
  const useCustomDates = form.get("customDateRange") === "on";
  const startsOn = useCustomDates
    ? parseDateInput(text(form, "startsOn"))
    : period.startsAt.toISOString().slice(0, 10);
  const endsOn = useCustomDates
    ? parseDateInput(text(form, "endsOn"))
    : period.endsAt.toISOString().slice(0, 10);
  if (!startsOn || !endsOn)
    throw new Error("Las fechas deben tener formato dd/mm/yyyy.");
  const rawSchedules = text(form, "daySchedules");
  let schedules: Array<{
    dayOfWeek: number;
    shiftKey?: string;
    startTime: string;
    endTime: string;
  }> = [];
  if (rawSchedules) {
    const parsed = JSON.parse(rawSchedules) as unknown;
    if (Array.isArray(parsed))
      schedules = parsed.filter(
        (
          item,
        ): item is {
          dayOfWeek: number;
          shiftKey?: string;
          startTime: string;
          endTime: string;
        } =>
          Boolean(item) &&
          typeof item === "object" &&
          Number.isInteger((item as { dayOfWeek?: unknown }).dayOfWeek) &&
          (typeof (item as { shiftKey?: unknown }).shiftKey === "undefined" ||
            typeof (item as { shiftKey?: unknown }).shiftKey === "string") &&
          typeof (item as { startTime?: unknown }).startTime === "string" &&
          typeof (item as { endTime?: unknown }).endTime === "string",
      );
  }
  if (!schedules.length && dayOfWeek && startTime && endTime)
    schedules = [{ dayOfWeek, startTime, endTime }];
  if (!schedules.length)
    throw new Error("Selecciona al menos un día con su horario.");
  const weeklyMinutes = schedules.reduce((total, schedule) => {
    const start = schedule.startTime.split(":").map(Number);
    const end = schedule.endTime.split(":").map(Number);
    return total + (end[0] * 60 + end[1]) - (start[0] * 60 + start[1]);
  }, 0);
  if (dedicationType === "MT" && weeklyMinutes > 20 * 60)
    throw new Error(
      "La disponibilidad de medio tiempo no puede superar 20 horas semanales.",
    );
  if (dedicationType === "MT") {
    const existingRules = await prisma.planeaIATeacherAvailabilityRule.findMany(
      {
        where: {
          institutionId: context.activeInstitutionId,
          teacherId,
          academicPeriodId,
          status: "ACTIVE",
          ...(ruleId ? { id: { not: ruleId } } : {}),
        },
        select: { startMinute: true, endMinute: true },
      },
    );
    const existingMinutes = existingRules.reduce(
      (total, rule) => total + rule.endMinute - rule.startMinute,
      0,
    );
    if (existingMinutes + weeklyMinutes > 20 * 60)
      throw new Error(
        "La disponibilidad acumulada de medio tiempo no puede superar 20 horas semanales.",
      );
  }
  const inputs = schedules.map((schedule) => {
    const [startHour, startMinute] = schedule.startTime.split(":").map(Number);
    const [endHour, endMinute] = schedule.endTime.split(":").map(Number);
    const window = schedule.shiftKey
      ? shiftWindows[schedule.shiftKey]
      : undefined;
    if (
      schedule.shiftKey &&
      (!window ||
        startHour * 60 + startMinute < window.startMinute ||
        endHour * 60 + endMinute > window.endMinute)
    )
      throw new Error(
        "El horario seleccionado no pertenece a la jornada indicada.",
      );
    return {
      actorId,
      institutionId: context.activeInstitutionId,
      teacherId,
      academicPeriodId,
      dedicationType,
      rule: {
        dayOfWeek: schedule.dayOfWeek,
        startMinute: startHour * 60 + startMinute,
        endMinute: endHour * 60 + endMinute,
        startsOn,
        endsOn,
        timeZone,
      },
    };
  });
  for (const [index, input] of inputs.entries()) {
    if (ruleId && index === 0)
      await updatePlaneaIATeacherAvailability({ ...input, ruleId });
    else await createPlaneaIATeacherAvailability(input);
  }
  revalidatePath("/planeaia");
}

export async function archiveTeacherAvailability(form: FormData) {
  const actorId = await requireUser();
  const context = await prisma.userActiveContext.findUnique({
    where: { userId: actorId },
    select: { activeInstitutionId: true },
  });
  const ruleId = integer(form, "ruleId");
  const teacherId = integer(form, "teacherId");
  if (!context || !ruleId || !teacherId)
    throw new Error("La regla de disponibilidad no es válida.");
  await archivePlaneaIATeacherAvailability({
    actorId,
    institutionId: context.activeInstitutionId,
    teacherId,
    ruleId,
  });
  revalidatePath("/planeaia");
}

export async function deleteTeacherAvailability(formData: FormData) {
  const actorId = await requireUser();
  const context = await prisma.userActiveContext.findUnique({
    where: { userId: actorId },
    select: { activeInstitutionId: true },
  });
  const ruleId = integer(formData, "ruleId");
  const teacherId = integer(formData, "teacherId");
  if (!context || !ruleId || !teacherId)
    throw new Error("La regla de disponibilidad no es válida.");
  await deletePlaneaIATeacherAvailability({
    actorId,
    institutionId: context.activeInstitutionId,
    teacherId,
    ruleId,
  });
  revalidatePath("/planeaia");
}

export async function generatePlaneaIASessionProposal(form: FormData) {
  const userId = await requireUser();
  const context = await prisma.userActiveContext.findUnique({
    where: { userId },
    select: { activeInstitutionId: true },
  });
  const assignmentId = integer(form, "teachingAssignmentId");
  const scheduleId = integer(form, "scheduleId");
  const programId = integer(form, "programId");
  const courseId = integer(form, "courseId");
  const academicPeriodId = integer(form, "academicPeriodId");
  const locale = text(form, "locale") === "en" ? "en" : "es-CO";
  const sessionDateValue = text(form, "sessionDate");
  const sessionDate = /^\d{4}-\d{2}-\d{2}$/.test(sessionDateValue)
    ? new Date(`${sessionDateValue}T12:00:00`)
    : null;
  const selectedAgendaItemIds = JSON.parse(
    text(form, "selectedAgendaItemIds") || "[]",
  ) as unknown;
  const selected = Array.isArray(selectedAgendaItemIds)
    ? selectedAgendaItemIds.filter(
        (value): value is string => typeof value === "string",
      )
    : [];
  if (!context || !selected.length || (!assignmentId && !scheduleId))
    throw new Error(
      "Selecciona una IES, un curso programado y al menos un tema de la agenda.",
    );
  let assignment: {
    programId: number;
    courseId: number;
    academicPeriodId: number;
    groupCode: string | null;
  } | null = null;
  if (assignmentId) {
    assignment = await prisma.teachingAssignment.findFirst({
      where: {
        id: assignmentId,
        userId,
        institutionId: context.activeInstitutionId,
        status: "ACTIVE",
      },
      select: {
        programId: true,
        courseId: true,
        academicPeriodId: true,
        groupCode: true,
      },
    });
  }
  if (!assignment && scheduleId && programId && courseId && academicPeriodId) {
    const schedule = await prisma.planeaIASchedule.findFirst({
      where: {
        id: scheduleId,
        institutionId: context.activeInstitutionId,
        programId,
        courseId,
        academicPeriodId,
        status: { in: ["DRAFT", "PUBLISHED"] },
      },
      select: { teacherId: true, groupCode: true },
    });
    if (schedule) {
      if (
        schedule.teacherId !== userId &&
        !(await isPlatformOperator(userId))
      ) {
        await authorizeInstitutionalAction(userId, "teaching.assign", {
          institutionId: context.activeInstitutionId,
          programId,
          courseId,
        });
      }
      assignment = {
        programId,
        courseId,
        academicPeriodId,
        groupCode: schedule.groupCode,
      };
    }
  }
  if (!assignment)
    throw new Error("El curso no tiene una asignación de horario válida.");
  const sessionKey = `${assignment.courseId}-${text(form, "sessionKey") || new Date().toISOString().slice(0, 10)}`;
  const plan = await createPlaneaIASessionPlan({
    userId,
    institutionId: context.activeInstitutionId,
    programId: assignment.programId,
    courseId: assignment.courseId,
    academicPeriodId: assignment.academicPeriodId,
    groupCode: assignment.groupCode,
    sessionKey,
    sessionDate,
    durationMinutes: integer(form, "durationMinutes") ?? 90,
    selectedAgendaItemIds: selected,
  });
  const proposal = await generatePlaneaIASessionPlanProposal({
    userId,
    institutionId: context.activeInstitutionId,
    sessionPlanId: plan.id,
    durationMinutes: integer(form, "durationMinutes") ?? 90,
    modality: text(form, "modality") || "Presencial",
    location: text(form, "location") || null,
    resources: text(form, "resources") || null,
    instruction: text(form, "instruction") || null,
    locale,
  });
  return { sessionPlanId: plan.id, proposal };
}

export async function approvePlaneaIASessionProposal(form: FormData) {
  const actorId = await requireUser();
  const context = await prisma.userActiveContext.findUnique({
    where: { userId: actorId },
    select: { activeInstitutionId: true },
  });
  const sessionPlanId = integer(form, "sessionPlanId");
  const content = JSON.parse(text(form, "content") || "{}");
  if (!context || !sessionPlanId)
    throw new Error("El plan de sesión no es válido.");
  await approvePlaneaIASessionPlan({
    actorId,
    institutionId: context.activeInstitutionId,
    sessionPlanId,
    content,
  });
  revalidatePath("/planeaia");
  return { ok: true };
}

export async function markPlaneaIASessionDelivered(form: FormData) {
  const actorId = await requireUser();
  const context = await prisma.userActiveContext.findUnique({
    where: { userId: actorId },
    select: { activeInstitutionId: true },
  });
  const sessionPlanId = integer(form, "sessionPlanId");
  if (!context || !sessionPlanId) throw new Error("El plan de sesión no es válido.");
  const current = await prisma.planeaIASessionPlan.findFirst({
    where: { id: sessionPlanId, institutionId: context.activeInstitutionId, createdById: actorId },
    select: { id: true, content: true, status: true },
  });
  if (!current) throw new Error("Solo puedes marcar como dictada una sesión propia.");
  if (current.status !== "APPROVED") throw new Error("Solo puedes cerrar una planeación aprobada.");
  const previous = current.content && typeof current.content === "object" && !Array.isArray(current.content)
    ? current.content as Record<string, unknown>
    : {};
  const deliveryEvidence = text(form, "deliveryEvidence");
  await prisma.$transaction(async (tx) => {
    await tx.planeaIASessionPlan.update({
      where: { id: current.id },
      data: {
        content: {
          ...previous,
          deliveryStatus: "DELIVERED",
          deliveredAt: new Date().toISOString(),
          deliveryEvidence,
        } as never,
      },
    });
    await tx.auditEvent.create({
      data: {
        actorId,
        institutionId: context.activeInstitutionId,
        action: "PLANEAIA_SESSION_DELIVERED",
        resourceType: "PlaneaIASessionPlan",
        resourceId: String(current.id),
        result: "SUCCESS",
        changes: { hasEvidence: Boolean(deliveryEvidence) },
      },
    });
  });
  revalidatePath("/planeaia");
  return { ok: true };
}

export async function createPlaneaIAResourceRequestFromSession(form: FormData) {
  const actorId = await requireUser();
  const context = await prisma.userActiveContext.findUnique({
    where: { userId: actorId },
    select: { activeInstitutionId: true },
  });
  const programId = integer(form, "programId");
  const courseId = integer(form, "courseId");
  const academicPeriodId = integer(form, "academicPeriodId");
  const sessionPlanId = integer(form, "sessionPlanId");
  const items = JSON.parse(text(form, "items") || "[]") as unknown;
  if (
    !context ||
    !programId ||
    !courseId ||
    !academicPeriodId ||
    !sessionPlanId ||
    !Array.isArray(items)
  )
    throw new Error("Completa el contexto de la solicitud de recursos.");
  await createPlaneaIAResourceRequest({
    actorId,
    institutionId: context.activeInstitutionId,
    programId,
    courseId,
    academicPeriodId,
    sessionPlanId,
    justification: text(form, "justification"),
    items: items as Array<{
      nameSnapshot: string;
      category: PlaneaIAResourceCategory;
      unit: string;
      quantity: number;
    }>,
  });
  revalidatePath("/planeaia/recursos");
  return { ok: true };
}

export async function savePlaneaIASpace(form: FormData) {
  const actorId = await requireUser();
  const context = await prisma.userActiveContext.findUnique({
    where: { userId: actorId },
    select: { activeInstitutionId: true },
  });
  const spaceId = integer(form, "spaceId");
  const input = {
    actorId,
    institutionId: context?.activeInstitutionId ?? -1,
    code: text(form, "code") || null,
    name: text(form, "name"),
    type: text(form, "type") as
      | "CLASSROOM"
      | "LABORATORY"
      | "SPORTS"
      | "COURT"
      | "POOL"
      | "GYM"
      | "AUDITORIUM"
      | "MUSIC",
    capacity: integer(form, "capacity"),
    locationLabel: text(form, "locationLabel") || null,
    status: text(form, "status") as "ACTIVE" | "INACTIVE" | "MAINTENANCE",
  };
  if (!context)
    throw new Error("Selecciona una IES activa antes de administrar espacios.");
  if (spaceId)
    await updatePlaneaIASpace({
      ...input,
      spaceId,
      status: input.status || "ACTIVE",
    });
  else await createPlaneaIASpace(input);
  revalidatePath("/planeaia");
}

export async function archivePlaneaIASpaceAction(form: FormData) {
  const actorId = await requireUser();
  const context = await prisma.userActiveContext.findUnique({
    where: { userId: actorId },
    select: { activeInstitutionId: true },
  });
  const spaceId = integer(form, "spaceId");
  if (!context || !spaceId) throw new Error("El espacio no es válido.");
  await archivePlaneaIASpace({
    actorId,
    institutionId: context.activeInstitutionId,
    spaceId,
  });
  revalidatePath("/planeaia");
}

export async function savePlaneaIAResource(form: FormData) {
  const actorId = await requireUser();
  const context = await prisma.userActiveContext.findUnique({
    where: { userId: actorId },
    select: { activeInstitutionId: true },
  });
  const resourceId = integer(form, "resourceId");
  const input = {
    actorId,
    institutionId: context?.activeInstitutionId ?? -1,
    name: text(form, "name"),
    category: text(form, "category") as PlaneaIAResourceCategory,
    unit: text(form, "unit"),
    quantityAvailable: integer(form, "quantityAvailable"),
    availabilityStatus: text(form, "availabilityStatus") as
      "AVAILABLE" | "PARTIAL" | "UNAVAILABLE" | "MAINTENANCE",
  };
  if (!context)
    throw new Error("Selecciona una IES activa antes de administrar recursos.");
  if (resourceId)
    await updatePlaneaIAResource({
      ...input,
      resourceId,
      availabilityStatus: input.availabilityStatus || "AVAILABLE",
    });
  else await createPlaneaIAResource(input);
  revalidatePath("/planeaia");
}

export async function archivePlaneaIAResourceAction(form: FormData) {
  const actorId = await requireUser();
  const context = await prisma.userActiveContext.findUnique({
    where: { userId: actorId },
    select: { activeInstitutionId: true },
  });
  const resourceId = integer(form, "resourceId");
  if (!context || !resourceId) throw new Error("El recurso no es válido.");
  await archivePlaneaIAResource({
    actorId,
    institutionId: context.activeInstitutionId,
    resourceId,
  });
  revalidatePath("/planeaia");
}

export async function findPlaneaIAScheduleCandidatesAction(form: FormData) {
  const actorId = await requireUser();
  const context = await prisma.userActiveContext.findUnique({
    where: { userId: actorId },
    select: { activeInstitutionId: true },
  });
  const programId = integer(form, "programId");
  const courseId = integer(form, "courseId");
  const teacherId = integer(form, "teacherId");
  const academicPeriodId = integer(form, "academicPeriodId");
  const durationMinutes = integer(form, "durationMinutes");
  const startDate = text(form, "startDate");
  const endDate = text(form, "endDate");
  if (
    !context ||
    !programId ||
    !courseId ||
    !teacherId ||
    !academicPeriodId ||
    !durationMinutes ||
    !startDate ||
    !endDate
  )
    throw new Error("Completa el curso, docente, período y rango de búsqueda.");
  const candidates = await findPlaneaIAScheduleCandidates({
    actorId,
    institutionId: context.activeInstitutionId,
    programId,
    courseId,
    teacherId,
    academicPeriodId,
    durationMinutes,
    startDate,
    endDate,
    groupCode: text(form, "groupCode") || null,
    locationLabel: text(form, "locationLabel") || null,
    resourceLabel: text(form, "resourceLabel") || null,
    spaceId: integer(form, "spaceId"),
  });
  return candidates.slice(0, 80);
}

export async function findPlaneaIAScheduleSlotOptionsAction(form: FormData) {
  const actorId = await requireUser();
  const context = await prisma.userActiveContext.findUnique({
    where: { userId: actorId },
    select: { activeInstitutionId: true },
  });
  const programId = integer(form, "programId");
  const courseId = integer(form, "courseId");
  const teacherId = integer(form, "teacherId");
  const academicPeriodId = integer(form, "academicPeriodId");
  const dayOfWeek = integer(form, "dayOfWeek");
  const startMinute = integer(form, "startMinute");
  const endMinute = integer(form, "endMinute");
  const scheduleId = integer(form, "scheduleId");
  const date = text(form, "date");
  const groupCode = text(form, "groupCode") || null;
  const spaceId = integer(form, "spaceId");
  const resourceLabel = text(form, "resourceLabel") || null;
  if (
    !context ||
    !programId ||
    !courseId ||
    !academicPeriodId ||
    !dayOfWeek ||
    startMinute === null ||
    endMinute === null ||
    !date
  )
    throw new Error("Completa el día y la franja horaria.");
  await authorizeInstitutionalAction(actorId, "teaching.assign", {
    institutionId: context.activeInstitutionId,
    programId,
  });
  const [publishedMap, period, audience, space, activeSpaces] =
    await Promise.all([
      prisma.curriculumMap.findFirst({
        where: {
          institutionId: context.activeInstitutionId,
          programId,
          status: "CURRENT",
          courses: { some: { courseId } },
        },
        select: { id: true },
      }),
      prisma.academicPeriod.findFirst({
        where: {
          id: academicPeriodId,
          institutionId: context.activeInstitutionId,
          status: { not: "ARCHIVED" },
        },
        select: { id: true },
      }),
      listPlaneaIAAvailabilityAudience({
        actorId,
        institutionId: context.activeInstitutionId,
        academicPeriodId,
      }),
      spaceId
        ? prisma.planeaIASpace.findFirst({
            where: {
              id: spaceId,
              institutionId: context.activeInstitutionId,
              status: "ACTIVE",
            },
            select: { id: true },
          })
        : null,
      prisma.planeaIASpace.findMany({
        where: {
          institutionId: context.activeInstitutionId,
          status: "ACTIVE",
        },
        select: { id: true },
      }),
    ]);
  if (!publishedMap)
    throw new Error("El programa no tiene una malla publicada vigente.");
  if (!period) throw new Error("El período académico no es válido.");
  if (spaceId && !space)
    throw new Error("El espacio seleccionado no está disponible.");
  const occurrenceDate = new Date(`${date}T00:00:00.000Z`);
  const [rules, exceptions, schedules] = await Promise.all([
    prisma.planeaIATeacherAvailabilityRule.findMany({
      where: {
        institutionId: context.activeInstitutionId,
        academicPeriodId,
        teacherId: {
          in: audience.teacherIds.length ? audience.teacherIds : [-1],
        },
        status: "ACTIVE",
        dayOfWeek,
        startMinute: { lte: startMinute },
        endMinute: { gte: endMinute },
        startsOn: { lte: occurrenceDate },
        endsOn: { gte: occurrenceDate },
      },
      select: { teacherId: true },
    }),
    prisma.planeaIAAvailabilityException.findMany({
      where: {
        institutionId: context.activeInstitutionId,
        academicPeriodId,
        teacherId: {
          in: audience.teacherIds.length ? audience.teacherIds : [-1],
        },
        exceptionDate: occurrenceDate,
      },
      select: { teacherId: true, kind: true },
    }),
    prisma.planeaIASchedule.findMany({
      where: {
        institutionId: context.activeInstitutionId,
        academicPeriodId,
        status: { in: ["DRAFT", "PUBLISHED"] },
        ...(scheduleId ? { id: { not: scheduleId } } : {}),
        recurrenceStartsOn: { lte: occurrenceDate },
        recurrenceEndsOn: { gte: occurrenceDate },
        dayOfWeek,
      },
      select: {
        id: true,
        teacherId: true,
        programId: true,
        courseId: true,
        groupCode: true,
        startMinute: true,
        endMinute: true,
        spaceId: true,
        locationLabel: true,
        resourceLabel: true,
      },
    }),
  ]);
  const excludedTeachers = new Set(
    exceptions
      .filter((exception) => exception.kind !== "BLOCK")
      .map((exception) => exception.teacherId),
  );
  const overlapping = schedules.filter(
    (schedule) =>
      startMinute < schedule.endMinute && endMinute > schedule.startMinute,
  );
  const isSharedOffering = (
    schedule: (typeof schedules)[number],
    candidateTeacherId = teacherId,
  ) =>
    Boolean(
      candidateTeacherId &&
      schedule.teacherId === candidateTeacherId &&
      schedule.programId !== programId &&
      schedule.courseId === courseId,
    );
  const occupiedTeachers = new Set(
    overlapping
      .filter(
        (schedule) =>
          schedule.teacherId && !isSharedOffering(schedule, schedule.teacherId),
      )
      .map((schedule) => schedule.teacherId),
  );
  const availableTeacherIds = new Set(
    rules
      .map((rule) => rule.teacherId)
      .filter(
        (teacherId) =>
          !excludedTeachers.has(teacherId) && !occupiedTeachers.has(teacherId),
      ),
  );
  const conflicts: string[] = [];
  if (
    groupCode &&
    overlapping.some(
      (schedule) =>
        !isSharedOffering(schedule) && schedule.groupCode === groupCode,
    )
  )
    conflicts.push(
      `El grupo ${groupCode} ya tiene una actividad en esta franja.`,
    );
  if (
    spaceId &&
    overlapping.some(
      (schedule) => !isSharedOffering(schedule) && schedule.spaceId === spaceId,
    )
  )
    conflicts.push("El espacio seleccionado ya está ocupado en esta franja.");
  if (
    resourceLabel &&
    overlapping.some(
      (schedule) =>
        !isSharedOffering(schedule) && schedule.resourceLabel === resourceLabel,
    )
  )
    conflicts.push("El recurso indicado ya está ocupado en esta franja.");
  return {
    teachers: audience.teachers.filter((teacher) =>
      availableTeacherIds.has(teacher.id),
    ),
    spaceIds: activeSpaces
      .filter(
        (spaceOption) =>
          !overlapping.some(
            (schedule) =>
              schedule.spaceId === spaceOption.id &&
              !isSharedOffering(schedule),
          ),
      )
      .map((spaceOption) => spaceOption.id),
    conflicts,
  };
}

export async function assignPlaneaIAScheduleAction(form: FormData) {
  const actorId = await requireUser();
  const context = await prisma.userActiveContext.findUnique({
    where: { userId: actorId },
    select: { activeInstitutionId: true },
  });
  const programId = integer(form, "programId");
  const courseId = integer(form, "courseId");
  const teacherId = integer(form, "teacherId");
  const academicPeriodId = integer(form, "academicPeriodId");
  const dayOfWeek = integer(form, "dayOfWeek");
  const startMinute = integer(form, "startMinute");
  const endMinute = integer(form, "endMinute");
  const scheduleId = integer(form, "scheduleId");
  if (
    !context ||
    !programId ||
    !courseId ||
    (!teacherId && !scheduleId) ||
    !academicPeriodId ||
    !dayOfWeek ||
    startMinute === null ||
    endMinute === null
  )
    throw new Error("Selecciona una franja válida para programar.");
  const modality = text(form, "modality") || "Presencial";
  const sessionLink = text(form, "sessionLink").trim();
  if (modality !== "Presencial" && !sessionLink)
    throw new Error("Ingresa el enlace de la sesión para una modalidad remota o virtual.");
  if (sessionLink && !/^https?:\/\//i.test(sessionLink))
    throw new Error("El enlace de la sesión debe comenzar con http:// o https://.");
  const schedule = await assignPlaneaIASchedule({
    actorId,
    scheduleId,
    institutionId: context.activeInstitutionId,
    programId,
    courseId,
    academicPeriodId,
    teacherId,
    groupCode: text(form, "groupCode") || null,
    dayOfWeek,
    startMinute,
    endMinute,
    recurrenceStartsOn: text(form, "startDate"),
    recurrenceEndsOn: text(form, "endDate"),
    timeZone: "America/Bogota",
    modality,
    locationLabel: text(form, "locationLabel") || null,
    sessionLink: modality === "Presencial" ? null : sessionLink,
    resourceLabel: text(form, "resourceLabel") || null,
    spaceId: integer(form, "spaceId"),
  });
  revalidatePath("/planeaia");
  return { id: schedule.id };
}

export async function publishPlaneaIAScheduleAction(form: FormData) {
  const actorId = await requireUser();
  const scheduleId = integer(form, "scheduleId");
  if (!scheduleId) throw new Error("El horario no es válido.");
  await publishPlaneaIASchedule({ actorId, scheduleId });
  revalidatePath("/planeaia");
  return { ok: true };
}

export async function deletePlaneaIAScheduleAction(form: FormData) {
  const actorId = await requireUser();
  const scheduleId = integer(form, "scheduleId");
  if (!scheduleId) throw new Error("La planificación no es válida.");
  await cancelPlaneaIASchedule({ actorId, scheduleId });
  revalidatePath("/planeaia");
  return { ok: true };
}
