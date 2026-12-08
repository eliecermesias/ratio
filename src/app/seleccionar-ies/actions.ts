"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/catalog/access";
import { setActiveInstitution } from "@/lib/institution-context";

export async function selectInstitutionContextAction(_previous: { error: string }, form: FormData) {
  try {
    const institutionId = Number(form.get("institutionId"));
    if (!Number.isInteger(institutionId) || institutionId < 1) return { error: "Selecciona una IES válida." };
    await setActiveInstitution(await requireUser(), institutionId);
  } catch (caught) {
    return { error: caught instanceof Error ? caught.message : "No fue posible preparar tu espacio." };
  }
  redirect("/dashboard");
}
