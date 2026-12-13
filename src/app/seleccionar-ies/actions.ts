"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/catalog/access";
import { getSelectableInstitutions, setActiveInstitution } from "@/lib/institution-context";

export async function searchInstitutionOptions(query: string) {
  const normalized = query.trim();
  if (normalized.length < 2) return [];
  return getSelectableInstitutions(await requireUser(), { query: normalized, take: 12 });
}

export async function selectInstitutionContextAction(_previous: { error: string }, form: FormData) {
  try {
    const userId = await requireUser();
    const requestedInstitutionId = Number(form.get("institutionId"));
    const selectable = Number.isInteger(requestedInstitutionId) && requestedInstitutionId > 0 ? [] : await getSelectableInstitutions(userId);
    const institutionId = Number.isInteger(requestedInstitutionId) && requestedInstitutionId > 0 ? requestedInstitutionId : selectable.length === 1 ? selectable[0].id : 0;
    if (!Number.isInteger(institutionId) || institutionId < 1) return { error: "Selecciona una IES válida." };
    await setActiveInstitution(userId, institutionId);
  } catch (caught) {
    return { error: caught instanceof Error ? caught.message : "No fue posible preparar tu espacio." };
  }
  redirect("/dashboard");
}
