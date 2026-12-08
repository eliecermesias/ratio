"use server";

import { requireUser } from "@/lib/catalog/access";
import type {
  ResponsibilityScopeType,
  SecurityProfileStatus,
} from "@/generated/prisma/client";
import {
  assignSecurityProfile,
  createInstitutionalSecurityProfile,
  revokeSecurityProfile,
  syncSecurityProfiles,
  updateSecurityProfileStatus,
} from "@/lib/security-governance";
import { revalidatePath } from "next/cache";

function numberField(form: FormData, name: string) {
  const value = Number(form.get(name));
  if (!Number.isInteger(value) || value < 1)
    throw new Error(`El campo ${name} no es válido.`);
  return value;
}

export async function createSecurityProfileAction(form: FormData) {
  const actorId = await requireUser();
  const institutionId = numberField(form, "institutionId");
  const code = String(form.get("code") ?? "").trim();
  const name = String(form.get("name") ?? "").trim();
  const responsibilityIds = form
    .getAll("responsibilityId")
    .map((value) => Number(value))
    .filter((value) => Number.isInteger(value) && value > 0);
  if (
    !/^[A-Z0-9_\-]{3,80}$/.test(code) ||
    name.length < 3 ||
    !responsibilityIds.length
  )
    throw new Error(
      "Completa el código, nombre y responsabilidades del perfil.",
    );
  await createInstitutionalSecurityProfile({
    actorId,
    institutionId,
    code,
    name,
    description: String(form.get("description") ?? ""),
    responsibilityIds,
  });
  revalidatePath("/seguridad/perfiles");
}

export async function assignSecurityProfileAction(form: FormData) {
  const actorId = await requireUser();
  const institutionId = numberField(form, "institutionId");
  const userId = numberField(form, "userId");
  const profileIds = form
    .getAll("profileId")
    .map((value) => Number(value))
    .filter((value) => Number.isInteger(value) && value > 0);
  if (!profileIds.length) throw new Error("Selecciona al menos un perfil.");
  for (const profileId of profileIds) {
    await assignSecurityProfile({
      actorId,
      userId,
      profileId,
      institutionId,
      scopeType: String(
        form.get("scopeType") || "INSTITUTION",
      ) as ResponsibilityScopeType,
      scopeId: form.get("scopeId") ? Number(form.get("scopeId")) : null,
      endsAt: form.get("endsAt") ? new Date(String(form.get("endsAt"))) : null,
    });
  }
  revalidatePath("/seguridad/asignaciones");
  revalidatePath("/seguridad/usuarios");
  revalidatePath("/seguridad");
}

export async function syncSecurityProfilesAction(form: FormData) {
  const actorId = await requireUser();
  const institutionId = numberField(form, "institutionId");
  const userId = numberField(form, "userId");
  const profileIds = form
    .getAll("profileId")
    .map((value) => Number(value))
    .filter((value) => Number.isInteger(value) && value > 0);
  await syncSecurityProfiles({ actorId, userId, institutionId, profileIds });
  revalidatePath("/seguridad/usuarios");
  revalidatePath("/seguridad/asignaciones");
  revalidatePath("/seguridad");
}

export async function revokeSecurityProfileAction(form: FormData) {
  const actorId = await requireUser();
  await revokeSecurityProfile({
    actorId,
    assignmentId: numberField(form, "assignmentId"),
  });
  revalidatePath("/seguridad/asignaciones");
  revalidatePath("/seguridad/usuarios");
}

export async function updateSecurityProfileStatusAction(form: FormData) {
  const actorId = await requireUser();
  const institutionId = numberField(form, "institutionId");
  const status = String(form.get("status") || "INACTIVE");
  if (status !== "ACTIVE" && status !== "INACTIVE")
    throw new Error("Estado de perfil no válido.");
  await updateSecurityProfileStatus({
    actorId,
    profileId: numberField(form, "profileId"),
    institutionId,
    status: status as SecurityProfileStatus,
  });
  revalidatePath("/seguridad/perfiles");
}
