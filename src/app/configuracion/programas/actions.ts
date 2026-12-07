"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/catalog/access";

export async function saveProgramCurricularConfiguration(form: FormData) {
  const userId = await requireUser();
  const programId = Number(form.get("programId"));
  const periodCount = Number(form.get("periodCount"));
  const periodLabel = String(form.get("periodLabel") ?? "").trim();
  const periodDurationWeeks = Number(form.get("periodDurationWeeks")) || null;
  const documentLabel = String(form.get("documentLabel") ?? "Microcurrículo").trim();
  const link = await prisma.userProgram.findFirst({ where: { programId, userInstitution: { userId, isActive: true, isArchived: false }, isActive: true, isArchived: false, disabledByInstitution: false }, select: { program: { select: { institutionId: true } } } });
  if (!link || periodCount < 1 || periodCount > 20 || !periodLabel || !documentLabel || (periodDurationWeeks !== null && (periodDurationWeeks < 1 || periodDurationWeeks > 52))) throw new Error("La configuración del programa no es válida.");
  await prisma.programCurricularConfiguration.upsert({ where: { programId }, create: { programId, institutionId: link.program.institutionId, periodCount, periodLabel, periodDurationWeeks, documentLabel }, update: { institutionId: link.program.institutionId, periodCount, periodLabel, periodDurationWeeks, documentLabel } });
  revalidatePath("/configuracion/programas");
  revalidatePath("/curricia");
}
