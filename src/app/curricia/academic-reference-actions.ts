"use server";

import { revalidatePath } from "next/cache";
import { requireCurriciaUser } from "@/lib/curricia/access";
import { createCurricularReference, setCurricularReferenceActive, updateCurricularReference } from "@/lib/syllabia/academic-configuration";

function value(form: FormData, key: string) {
  return String(form.get(key) ?? "").trim();
}

export async function createProgramAcademicReference(form: FormData) {
  const userId = await requireCurriciaUser();
  const programId = Number(value(form, "programId"));
  const type = value(form, "type");
  const scope = value(form, "scope");
  const code = value(form, "code");
  const title = value(form, "title");
  const titleEnglish = value(form, "titleEnglish") || null;
  const scopeLabel = value(form, "scopeLabel") || null;

  if (!Number.isInteger(programId) || programId < 1) {
    throw new Error("No se pudo identificar el programa.");
  }
  if (!["PEO", "COMPETENCY", "RA"].includes(type)) {
    throw new Error("Selecciona un tipo de referencia válido.");
  }
  if (!["INSTITUTION", "FACULTY", "PROGRAM"].includes(scope)) {
    throw new Error("Selecciona un alcance académico válido.");
  }
  if (!code || !title) {
    throw new Error("Completa el código y el texto de la referencia.");
  }

  await createCurricularReference(userId, {
    programId,
    type: type as "PEO" | "COMPETENCY" | "RA",
    scope: scope as "INSTITUTION" | "FACULTY" | "PROGRAM",
    code,
    title,
    titleEnglish,
    scopeLabel,
  });

  revalidatePath("/curricia");
  revalidatePath("/configuracion/academica");
}

export async function updateProgramAcademicReference(form: FormData) {
  const userId = await requireCurriciaUser();
  const referenceId = Number(value(form, "referenceId"));
  const title = value(form, "title");
  const titleEnglish = value(form, "titleEnglish") || null;
  const scopeLabel = value(form, "scopeLabel") || null;
  if (!Number.isInteger(referenceId) || referenceId < 1 || !title) throw new Error("Completa el texto de la referencia.");
  await updateCurricularReference(userId, referenceId, { title, titleEnglish, scopeLabel });
  revalidatePath("/curricia");
  revalidatePath("/syllabia");
}

export async function setProgramAcademicReferenceActive(form: FormData) {
  const userId = await requireCurriciaUser();
  const referenceId = Number(value(form, "referenceId"));
  const isActive = value(form, "isActive") === "true";
  if (!Number.isInteger(referenceId) || referenceId < 1) throw new Error("No se pudo identificar la referencia.");
  await setCurricularReferenceActive(userId, referenceId, isActive);
  revalidatePath("/curricia");
  revalidatePath("/syllabia");
}
