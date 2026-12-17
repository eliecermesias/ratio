"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { isPlatformOperator, requireUser } from "@/lib/catalog/access";
import { normalizeSyllabiaElementCodes, normalizeSyllabiaElementOrder } from "@/lib/syllabia/elements";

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

export async function saveProgramSyllabiaElements(form: FormData) {
  const userId = await requireUser();
  const programId = Number(form.get("programId"));
  const raw = String(form.get("syllabiaElements") ?? "");
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("La selección de elementos de SyllabIA no es válida.");
  }
  if (!Array.isArray(parsed)) throw new Error("La selección de elementos de SyllabIA no es válida.");
  const selected = normalizeSyllabiaElementCodes(parsed);
  if (selected.length !== new Set(parsed).size) throw new Error("La selección contiene elementos no reconocidos.");
  const platformOperator = await isPlatformOperator(userId);
  const programAccess = platformOperator
    ? await prisma.academicProgramCatalogEntry.findUnique({ where: { id: programId }, select: { institutionId: true } })
    : await prisma.userProgram.findFirst({ where: { programId, userInstitution: { userId, isActive: true, isArchived: false }, isActive: true, isArchived: false, disabledByInstitution: false }, select: { program: { select: { institutionId: true } } } });
  const institutionId = programAccess && "institutionId" in programAccess ? programAccess.institutionId : programAccess?.program.institutionId;
  if (!institutionId) throw new Error("No tienes acceso a configurar este programa.");
  await prisma.programCurricularConfiguration.upsert({ where: { programId }, create: { programId, institutionId, syllabiaElements: selected }, update: { syllabiaElements: selected } });
  revalidatePath("/configuracion/programas");
  revalidatePath("/syllabia");
}

export async function saveProgramSyllabiaElementOrder(form: FormData) {
  const userId = await requireUser();
  const programId = Number(form.get("programId"));
  const raw = String(form.get("syllabiaElementOrder") ?? "");
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("El orden de elementos de SyllabIA no es válido.");
  }
  if (!Array.isArray(parsed)) throw new Error("El orden de elementos de SyllabIA no es válido.");
  const normalized = normalizeSyllabiaElementOrder(parsed);
  const allowed = new Set(normalized);
  if (new Set(parsed).size !== parsed.length || parsed.some((item) => typeof item !== "string" || !allowed.has(item as never))) throw new Error("El orden contiene elementos no reconocidos.");
  const platformOperator = await isPlatformOperator(userId);
  const programAccess = platformOperator
    ? await prisma.academicProgramCatalogEntry.findUnique({ where: { id: programId }, select: { institutionId: true } })
    : await prisma.userProgram.findFirst({ where: { programId, userInstitution: { userId, isActive: true, isArchived: false }, isActive: true, isArchived: false, disabledByInstitution: false }, select: { program: { select: { institutionId: true } } } });
  const institutionId = programAccess && "institutionId" in programAccess ? programAccess.institutionId : programAccess?.program.institutionId;
  if (!institutionId) throw new Error("No tienes acceso a configurar este programa.");
  await prisma.programCurricularConfiguration.upsert({ where: { programId }, create: { programId, institutionId, syllabiaElementOrder: normalized }, update: { syllabiaElementOrder: normalized } });
  revalidatePath("/configuracion/programas");
  revalidatePath("/syllabia");
}
