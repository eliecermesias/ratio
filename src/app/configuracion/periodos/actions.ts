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

export async function saveAcademicPeriod(form: FormData) {
  const userId = await requireUser();
  const institutionId = Number(form.get("institutionId"));
  const code = String(form.get("code") ?? "").trim().toUpperCase();
  const name = String(form.get("name") ?? "").trim();
  const startsAt = String(form.get("startsAt") ?? "");
  const endsAt = String(form.get("endsAt") ?? "");
  const status = String(form.get("status") ?? "PLANNED") as "PLANNED" | "OPEN" | "CLOSED" | "ARCHIVED";
  if (!Number.isInteger(institutionId) || !code || !name || !startsAt || !endsAt || !["PLANNED", "OPEN", "CLOSED", "ARCHIVED"].includes(status) || new Date(startsAt) > new Date(endsAt)) {
    throw new Error("Completa correctamente el período académico.");
  }
  await requireInstitutionAccess(userId, institutionId);
  await prisma.$transaction(async (tx) => {
    if (status === "OPEN") await tx.academicPeriod.updateMany({ where: { institutionId, isCurrent: true }, data: { isCurrent: false } });
    await tx.academicPeriod.upsert({
      where: { institutionId_code: { institutionId, code } },
      create: { institutionId, code, name, startsAt: new Date(startsAt), endsAt: new Date(endsAt), status, isCurrent: status === "OPEN" },
      update: { name, startsAt: new Date(startsAt), endsAt: new Date(endsAt), status, isCurrent: status === "OPEN" },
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
