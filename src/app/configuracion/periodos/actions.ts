"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/catalog/access";

async function requireInstitutionAccess(userId: number, institutionId: number) {
  const membership = await prisma.userInstitution.findFirst({
    where: { userId, institutionId, isActive: true, isArchived: false },
    select: { institutionId: true },
  });
  if (!membership) throw new Error("No tienes acceso a esta institución.");
}

function parsePeriodDate(value: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date;
}

export async function saveAcademicPeriod(form: FormData) {
  const userId = await requireUser();
  const institutionId = Number(form.get("institutionId"));
  const code = String(form.get("code") ?? "").trim().toUpperCase();
  const name = String(form.get("name") ?? "").trim();
  const startsAt = parsePeriodDate(String(form.get("startsAt") ?? ""));
  const endsAt = parsePeriodDate(String(form.get("endsAt") ?? ""));
  const status = String(form.get("status") ?? "PLANNED") as "PLANNED" | "OPEN" | "CLOSED" | "ARCHIVED";
  if (!Number.isInteger(institutionId) || !code || !name || !startsAt || !endsAt || !["PLANNED", "OPEN", "CLOSED", "ARCHIVED"].includes(status) || startsAt > endsAt) {
    throw new Error("Completa el período con fechas válidas en formato dd/mm/yyyy.");
  }
  await requireInstitutionAccess(userId, institutionId);
  await prisma.$transaction(async (tx) => {
    if (status === "OPEN") await tx.academicPeriod.updateMany({ where: { institutionId, isCurrent: true }, data: { isCurrent: false } });
    await tx.academicPeriod.upsert({
      where: { institutionId_code: { institutionId, code } },
      create: { institutionId, code, name, startsAt, endsAt, status, isCurrent: status === "OPEN" },
      update: { name, startsAt, endsAt, status, isCurrent: status === "OPEN" },
    });
  });
  revalidatePath("/configuracion/periodos");
}

export async function archiveAcademicPeriod(form: FormData) {
  const userId = await requireUser();
  const id = Number(form.get("id"));
  const period = await prisma.academicPeriod.findUnique({ where: { id }, select: { institutionId: true } });
  if (!period) throw new Error("El período académico no existe.");
  await requireInstitutionAccess(userId, period.institutionId);
  await prisma.academicPeriod.update({ where: { id }, data: { status: "ARCHIVED", isCurrent: false } });
  revalidatePath("/configuracion/periodos");
}

export async function deleteAcademicPeriod(form: FormData) {
  const userId = await requireUser();
  const id = Number(form.get("id"));
  if (!Number.isInteger(id) || id <= 0) throw new Error("El período académico no es válido.");
  const period = await prisma.academicPeriod.findUnique({ where: { id }, select: { id: true, institutionId: true, code: true, isCurrent: true, _count: { select: { teachingAssignments: true, planeaIaSessionPlans: true, planeaIaResourceRequests: true, planeaIaSchedules: true, planeaIaAvailabilityRules: true, planeaIaAvailabilityExceptions: true } } } });
  if (!period) throw new Error("El período académico no existe.");
  await requireInstitutionAccess(userId, period.institutionId);
  if (period.isCurrent) throw new Error("No puedes eliminar el período actual. Primero abre otro período.");
  const dependencyCount = Object.values(period._count).reduce((total, count) => total + count, 0);
  if (dependencyCount > 0) throw new Error(`No se puede eliminar ${period.code} porque tiene ${dependencyCount} registros asociados. Archívalo para conservar su historial.`);
  await prisma.$transaction(async (tx) => {
    await tx.academicPeriod.delete({ where: { id: period.id } });
    await tx.auditEvent.create({ data: { actorId: userId, institutionId: period.institutionId, action: "ACADEMIC_PERIOD_DELETED", resourceType: "AcademicPeriod", resourceId: String(period.id), result: "SUCCESS", changes: { code: period.code } } });
  });
  revalidatePath("/configuracion/periodos");
}
