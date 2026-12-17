"use server";

import { revalidatePath } from "next/cache";
import { requireCurriciaUser } from "@/lib/curricia/access";
import { updateCurricularReference } from "@/lib/syllabia/academic-configuration";

export async function updateProgramAcademicReference(form: FormData) {
  const userId = await requireCurriciaUser();
  const referenceId = Number(String(form.get("referenceId") ?? ""));
  const title = String(form.get("title") ?? "").trim();
  const titleEnglish = String(form.get("titleEnglish") ?? "").trim() || null;
  const scopeLabel = String(form.get("scopeLabel") ?? "").trim() || null;
  if (!Number.isInteger(referenceId) || referenceId < 1 || !title) throw new Error("Escribe el texto de la referencia.");
  await updateCurricularReference(userId, referenceId, { title, titleEnglish, scopeLabel });
  revalidatePath("/syllabia");
}
