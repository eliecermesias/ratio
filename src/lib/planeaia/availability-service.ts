import { resolveInstitutionalContext } from "../institutional-authorization.ts";
import { prisma } from "../prisma.ts";
import type { PlaneaIATeacherDedicationType } from "../../generated/prisma/client.ts";
import {
  assertValidAvailabilityRule,
  previewWeeklyAvailability,
  type AvailabilityException,
  type WeeklyAvailabilityRule,
} from "./scheduling-policy.ts";
import { authorizePlaneaIAAvailabilityManagement } from "./availability-authorization.ts";

export async function createPlaneaIATeacherAvailability(input: {
  actorId: number;
  institutionId: number;
  teacherId: number;
  academicPeriodId: number;
  dedicationType: PlaneaIATeacherDedicationType;
  rule: WeeklyAvailabilityRule;
}) {
  assertValidAvailabilityRule(input.rule);
  await authorizePlaneaIAAvailabilityManagement(input);
  return prisma.$transaction(async (tx) => {
    const period = await tx.academicPeriod.findFirst({
      where: {
        id: input.academicPeriodId,
        institutionId: input.institutionId,
        status: { not: "ARCHIVED" },
      },
      select: { id: true, startsAt: true, endsAt: true },
    });
    if (
      !period ||
      input.rule.startsOn < period.startsAt.toISOString().slice(0, 10) ||
      input.rule.endsOn > period.endsAt.toISOString().slice(0, 10)
    )
      throw new Error(
        "La disponibilidad debe estar dentro del período académico.",
      );
    const rule = await tx.planeaIATeacherAvailabilityRule.create({
      data: {
        institutionId: input.institutionId,
        teacherId: input.teacherId,
        academicPeriodId: input.academicPeriodId,
        dayOfWeek: input.rule.dayOfWeek,
        startMinute: input.rule.startMinute,
        endMinute: input.rule.endMinute,
        startsOn: new Date(`${input.rule.startsOn}T00:00:00.000Z`),
        endsOn: new Date(`${input.rule.endsOn}T00:00:00.000Z`),
        timeZone: input.rule.timeZone,
        dedicationType: input.dedicationType,
        createdById: input.actorId,
      },
    });
    await tx.auditEvent.create({
      data: {
        actorId: input.actorId,
        institutionId: input.institutionId,
        action: "PLANEAIA_TEACHER_AVAILABILITY_CREATED",
        resourceType: "PlaneaIATeacherAvailabilityRule",
        resourceId: String(rule.id),
        result: "SUCCESS",
        changes: {
          academicPeriodId: input.academicPeriodId,
          dayOfWeek: input.rule.dayOfWeek,
          startMinute: input.rule.startMinute,
          endMinute: input.rule.endMinute,
          startsOn: input.rule.startsOn,
          endsOn: input.rule.endsOn,
          timeZone: input.rule.timeZone,
        },
      },
    });
    return rule;
  });
}

export async function updatePlaneaIATeacherAvailability(input: {
  actorId: number;
  institutionId: number;
  ruleId: number;
  teacherId: number;
  academicPeriodId: number;
  dedicationType: PlaneaIATeacherDedicationType;
  rule: WeeklyAvailabilityRule;
}) {
  assertValidAvailabilityRule(input.rule);
  await authorizePlaneaIAAvailabilityManagement(input);
  return prisma.$transaction(async (tx) => {
    const current = await tx.planeaIATeacherAvailabilityRule.findFirst({
      where: {
        id: input.ruleId,
        institutionId: input.institutionId,
        teacherId: input.teacherId,
        academicPeriodId: input.academicPeriodId,
      },
      select: { id: true },
    });
    const period = await tx.academicPeriod.findFirst({
      where: {
        id: input.academicPeriodId,
        institutionId: input.institutionId,
        status: { not: "ARCHIVED" },
      },
      select: { startsAt: true, endsAt: true },
    });
    if (!current || !period)
      throw new Error("La regla o el período no pertenecen a la IES activa.");
    if (
      input.rule.startsOn < period.startsAt.toISOString().slice(0, 10) ||
      input.rule.endsOn > period.endsAt.toISOString().slice(0, 10)
    )
      throw new Error(
        "La disponibilidad debe estar dentro del período académico.",
      );
    const rule = await tx.planeaIATeacherAvailabilityRule.update({
      where: { id: current.id },
      data: {
        dayOfWeek: input.rule.dayOfWeek,
        startMinute: input.rule.startMinute,
        endMinute: input.rule.endMinute,
        startsOn: new Date(`${input.rule.startsOn}T00:00:00.000Z`),
        endsOn: new Date(`${input.rule.endsOn}T00:00:00.000Z`),
        timeZone: input.rule.timeZone,
        dedicationType: input.dedicationType,
        status: "ACTIVE",
      },
    });
    await tx.auditEvent.create({
      data: {
        actorId: input.actorId,
        institutionId: input.institutionId,
        action: "PLANEAIA_TEACHER_AVAILABILITY_UPDATED",
        resourceType: "PlaneaIATeacherAvailabilityRule",
        resourceId: String(rule.id),
        result: "SUCCESS",
        changes: {
          teacherId: input.teacherId,
          academicPeriodId: input.academicPeriodId,
          dayOfWeek: input.rule.dayOfWeek,
          startMinute: input.rule.startMinute,
          endMinute: input.rule.endMinute,
        },
      },
    });
    return rule;
  });
}

export async function archivePlaneaIATeacherAvailability(input: {
  actorId: number;
  institutionId: number;
  teacherId: number;
  ruleId: number;
}) {
  const currentForAuthorization =
    await prisma.planeaIATeacherAvailabilityRule.findFirst({
      where: {
        id: input.ruleId,
        institutionId: input.institutionId,
        teacherId: input.teacherId,
      },
      select: { academicPeriodId: true },
    });
  if (!currentForAuthorization)
    throw new Error("La regla de disponibilidad no existe en la IES activa.");
  await authorizePlaneaIAAvailabilityManagement({
    ...input,
    academicPeriodId: currentForAuthorization.academicPeriodId,
  });
  return prisma.$transaction(async (tx) => {
    const current = await tx.planeaIATeacherAvailabilityRule.findFirst({
      where: {
        id: input.ruleId,
        institutionId: input.institutionId,
        teacherId: input.teacherId,
      },
      select: { id: true },
    });
    if (!current)
      throw new Error("La regla de disponibilidad no existe en la IES activa.");
    const rule = await tx.planeaIATeacherAvailabilityRule.update({
      where: { id: current.id },
      data: { status: "ARCHIVED" },
    });
    await tx.auditEvent.create({
      data: {
        actorId: input.actorId,
        institutionId: input.institutionId,
        action: "PLANEAIA_TEACHER_AVAILABILITY_ARCHIVED",
        resourceType: "PlaneaIATeacherAvailabilityRule",
        resourceId: String(rule.id),
        result: "SUCCESS",
        changes: { teacherId: input.teacherId },
      },
    });
    return rule;
  });
}

export async function deletePlaneaIATeacherAvailability(input: {
  actorId: number;
  institutionId: number;
  teacherId: number;
  ruleId: number;
}) {
  const currentForAuthorization =
    await prisma.planeaIATeacherAvailabilityRule.findFirst({
      where: {
        id: input.ruleId,
        institutionId: input.institutionId,
        teacherId: input.teacherId,
      },
      select: { academicPeriodId: true },
    });
  if (!currentForAuthorization)
    throw new Error("La regla de disponibilidad no existe en la IES activa.");
  await authorizePlaneaIAAvailabilityManagement({
    ...input,
    academicPeriodId: currentForAuthorization.academicPeriodId,
  });
  return prisma.$transaction(async (tx) => {
    const current = await tx.planeaIATeacherAvailabilityRule.findFirst({
      where: {
        id: input.ruleId,
        institutionId: input.institutionId,
        teacherId: input.teacherId,
      },
      select: { id: true, academicPeriodId: true },
    });
    if (!current)
      throw new Error("La regla de disponibilidad no existe en la IES activa.");
    const exceptionCount = await tx.planeaIAAvailabilityException.count({
      where: { ruleId: current.id, institutionId: input.institutionId },
    });
    await tx.planeaIATeacherAvailabilityRule.delete({
      where: { id: current.id },
    });
    await tx.auditEvent.create({
      data: {
        actorId: input.actorId,
        institutionId: input.institutionId,
        action: "PLANEAIA_TEACHER_AVAILABILITY_DELETED",
        resourceType: "PlaneaIATeacherAvailabilityRule",
        resourceId: String(current.id),
        result: "SUCCESS",
        changes: {
          teacherId: input.teacherId,
          academicPeriodId: current.academicPeriodId,
          preservedExceptionCount: exceptionCount,
        },
      },
    });
    return { id: current.id };
  });
}

export async function createPlaneaIAAvailabilityException(input: {
  actorId: number;
  institutionId: number;
  teacherId: number;
  ruleId: number;
  exceptionDate: string;
  kind: "HOLIDAY" | "ABSENCE" | "BLOCK";
  reason: string;
}) {
  if (input.actorId !== input.teacherId)
    throw new Error("Solo el docente puede registrar sus propias excepciones.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.exceptionDate) || !input.reason.trim())
    throw new Error("La excepción requiere fecha y motivo.");
  await resolveInstitutionalContext(input.actorId, input.institutionId);
  return prisma.$transaction(async (tx) => {
    const rule = await tx.planeaIATeacherAvailabilityRule.findFirst({
      where: {
        id: input.ruleId,
        institutionId: input.institutionId,
        teacherId: input.teacherId,
      },
      select: { id: true, academicPeriodId: true },
    });
    if (!rule)
      throw new Error("La regla de disponibilidad no existe en la IES activa.");
    const exception = await tx.planeaIAAvailabilityException.create({
      data: {
        institutionId: input.institutionId,
        teacherId: input.teacherId,
        ruleId: rule.id,
        academicPeriodId: rule.academicPeriodId,
        exceptionDate: new Date(`${input.exceptionDate}T00:00:00.000Z`),
        kind: input.kind,
        reason: input.reason.trim(),
        createdById: input.actorId,
      },
    });
    await tx.auditEvent.create({
      data: {
        actorId: input.actorId,
        institutionId: input.institutionId,
        action: "PLANEAIA_TEACHER_AVAILABILITY_EXCEPTION_CREATED",
        resourceType: "PlaneaIAAvailabilityException",
        resourceId: String(exception.id),
        result: "SUCCESS",
        changes: {
          ruleId: rule.id,
          exceptionDate: input.exceptionDate,
          kind: input.kind,
        },
      },
    });
    return exception;
  });
}

export function previewPlaneaIAAvailability(
  rule: WeeklyAvailabilityRule,
  exceptions: AvailabilityException[] = [],
) {
  return previewWeeklyAvailability(rule, exceptions);
}
