"use server";

import { requireUser } from "@/lib/catalog/access";
import type {
  ResponsibilityScopeType,
  SecurityProfileStatus,
} from "@/generated/prisma/client";
import {
  assignSecurityProfile,
  createInstitutionalResponsibility,
  deleteInstitutionalSecurityProfile,
  createInstitutionalSecurityProfile,
  revokeSecurityProfile,
  syncProfileResponsibilities,
  syncResponsibilityPermissions,
  syncSecurityProfiles,
  updateInstitutionalResponsibility,
  updateInstitutionalSecurityProfile,
  updateSecurityProfileStatus,
} from "@/lib/security-governance";
import { revalidatePath } from "next/cache";
import { getEffectiveInstitutionalPermissions } from "@/lib/institutional-authorization";
import { isPlatformOperator } from "@/lib/catalog/access";
import { prisma } from "@/lib/prisma";

function numberField(form: FormData, name: string) {
  const value = Number(form.get(name));
  if (!Number.isInteger(value) || value < 1)
    throw new Error(`El campo ${name} no es válido.`);
  return value;
}

function facultyFields(form: FormData) {
  const name = String(form.get("name") ?? "").trim().replace(/\s+/g, " ");
  const enteredCode = String(form.get("code") ?? "").trim();
  const generatedCode = name.split(" ").filter(Boolean).map((word) => word[0]).join("").slice(0, 8);
  const code = (enteredCode || generatedCode).toUpperCase().replace(/[^A-ZÁÉÍÓÚÜÑ0-9_-]/g, "_").replace(/_+/g, "_").slice(0, 40);
  if (name.length < 3) throw new Error("Escribe un nombre de facultad de al menos 3 caracteres.");
  if (code.length < 2) throw new Error("Indica un código de facultad de al menos 2 caracteres o deja que RATIO lo genere.");
  return { code, name };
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

export async function createFacultyAction(form: FormData) {
  const userId = await requireUser();
  const institutionId = numberField(form, "institutionId");
  const canManage = (await isPlatformOperator(userId)) || (await getEffectiveInstitutionalPermissions(userId)).has("security.responsibilities.manage");
  if (!canManage) throw new Error("No tienes permiso para administrar facultades.");
  const { code, name } = facultyFields(form);
  await prisma.academicFaculty.create({ data: { institutionId, code, name } });
  revalidatePath("/seguridad/facultades"); revalidatePath("/configuracion/facultades");
}

export async function updateFacultyAction(form: FormData) {
  const userId = await requireUser();
  const institutionId = numberField(form, "institutionId");
  const canManage = (await isPlatformOperator(userId)) || (await getEffectiveInstitutionalPermissions(userId)).has("security.responsibilities.manage");
  if (!canManage) throw new Error("No tienes permiso para administrar facultades.");
  const facultyId = numberField(form, "facultyId");
  const { code, name } = facultyFields(form);
  const faculty = await prisma.academicFaculty.findFirst({ where: { id: facultyId, institutionId }, select: { id: true } });
  if (!faculty) throw new Error("La facultad no pertenece a la IES activa.");
  await prisma.academicFaculty.update({ where: { id: facultyId }, data: { code, name } });
  revalidatePath("/seguridad/facultades"); revalidatePath("/configuracion/facultades");
}

export async function syncFacultyProgramsAction(form: FormData) {
  const userId = await requireUser();
  const institutionId = numberField(form, "institutionId");
  const canManage = (await isPlatformOperator(userId)) || (await getEffectiveInstitutionalPermissions(userId)).has("security.responsibilities.manage");
  if (!canManage) throw new Error("No tienes permiso para clasificar programas.");
  const facultyId = numberField(form, "facultyId");
  const programIds = form.getAll("programId").map((value) => Number(value)).filter((value) => Number.isInteger(value) && value > 0);
  const faculty = await prisma.academicFaculty.findFirst({ where: { id: facultyId, institutionId, isEnabled: true }, select: { id: true } });
  if (!faculty) throw new Error("La facultad no pertenece a la IES activa.");
  await prisma.$transaction([
    prisma.academicProgramCatalogEntry.updateMany({ where: { institutionId, facultyId }, data: { facultyId: null } }),
    ...(programIds.length ? [prisma.academicProgramCatalogEntry.updateMany({ where: { institutionId, id: { in: programIds } }, data: { facultyId } })] : []),
  ]);
  revalidatePath("/seguridad/facultades"); revalidatePath("/configuracion/facultades");
  revalidatePath("/curricia");
}

export async function assignOrganizationalLeaderAction(form: FormData) {
  const actorId = await requireUser();
  const institutionId = numberField(form, "institutionId");
  const userId = numberField(form, "userId");
  const scopeId = numberField(form, "scopeId");
  const scopeType = String(form.get("scopeType") ?? "");
  const responsibilityCode = String(form.get("responsibilityCode") ?? "");
  if ((scopeType !== "FACULTY" && scopeType !== "PROGRAM") || !["DECANO", "DIRECTOR_PROGRAMA"].includes(responsibilityCode)) throw new Error("El cargo y alcance no son válidos.");
  if ((responsibilityCode === "DECANO" && scopeType !== "FACULTY") || (responsibilityCode === "DIRECTOR_PROGRAMA" && scopeType !== "PROGRAM")) throw new Error("El cargo no corresponde al alcance seleccionado.");
  const canManage = (await isPlatformOperator(actorId)) || (await getEffectiveInstitutionalPermissions(actorId)).has("security.profiles.manage");
  if (!canManage) throw new Error("No tienes permiso para asignar responsables.");
  const profile = await prisma.securityProfile.findFirst({ where: { code: responsibilityCode, type: "INSTITUTIONAL", status: "ACTIVE", OR: [{ institutionId }, { institutionId: null }] }, select: { id: true } });
  if (!profile) throw new Error(`No existe un perfil activo para ${responsibilityCode}.`);
  const sameAssignment = await prisma.userSecurityProfileAssignment.findFirst({ where: { userId, profileId: profile.id, institutionId, scopeType: scopeType as ResponsibilityScopeType, scopeId, status: "ACTIVE" }, select: { id: true } });
  if (!sameAssignment) {
    await prisma.userSecurityProfileAssignment.updateMany({
      where: {
        institutionId,
        scopeType: scopeType as ResponsibilityScopeType,
        scopeId,
        status: "ACTIVE",
        profile: { responsibilities: { some: { responsibility: { code: responsibilityCode } } } },
      },
      data: { status: "REVOKED", endsAt: new Date() },
    });
  }
  await assignSecurityProfile({ actorId, userId, profileId: profile.id, institutionId, scopeType: scopeType as ResponsibilityScopeType, scopeId });
  revalidatePath("/configuracion/facultades"); revalidatePath("/seguridad/facultades"); revalidatePath("/seguridad/asignaciones");
}

export async function assignProgramFacultyAction(form: FormData) {
  const userId = await requireUser();
  const institutionId = numberField(form, "institutionId");
  const canManage = (await isPlatformOperator(userId)) || (await getEffectiveInstitutionalPermissions(userId)).has("security.responsibilities.manage");
  if (!canManage) throw new Error("No tienes permiso para clasificar programas.");
  const programId = numberField(form, "programId");
  const facultyId = Number(form.get("facultyId"));
  if (!Number.isInteger(facultyId) || facultyId < 1) throw new Error("Selecciona una facultad.");
  const faculty = await prisma.academicFaculty.findFirst({ where: { id: facultyId, institutionId, isEnabled: true }, select: { id: true } });
  const program = await prisma.academicProgramCatalogEntry.findFirst({ where: { id: programId, institutionId }, select: { id: true } });
  if (!faculty || !program) throw new Error("La facultad y el programa deben pertenecer a la IES activa.");
  await prisma.academicProgramCatalogEntry.update({ where: { id: programId }, data: { facultyId } });
  revalidatePath("/seguridad/facultades");
  revalidatePath("/curricia");
}

export async function syncSecurityProfilesAction(form: FormData) {
  try {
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
    return { ok: true as const };
  } catch (error) {
    return { ok: false as const, error: error instanceof Error ? error.message : "No fue posible actualizar los perfiles." };
  }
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

export async function updateSecurityProfileAction(form: FormData) {
  const actorId = await requireUser();
  await updateInstitutionalSecurityProfile({ actorId, institutionId: numberField(form, "institutionId"), profileId: numberField(form, "profileId"), code: String(form.get("code") ?? ""), name: String(form.get("name") ?? ""), description: String(form.get("description") ?? "") });
  revalidatePath("/seguridad/perfiles");
  revalidatePath("/seguridad/usuarios");
}

export async function deleteSecurityProfileAction(form: FormData) {
  const actorId = await requireUser();
  await deleteInstitutionalSecurityProfile({ actorId, institutionId: numberField(form, "institutionId"), profileId: numberField(form, "profileId") });
  revalidatePath("/seguridad/perfiles");
  revalidatePath("/seguridad/usuarios");
}

export async function createResponsibilityAction(form: FormData) {
  const actorId = await requireUser();
  await createInstitutionalResponsibility({ actorId, institutionId: numberField(form, "institutionId"), code: String(form.get("code") ?? ""), name: String(form.get("name") ?? ""), description: String(form.get("description") ?? ""), permissionIds: form.getAll("permissionId").map(Number).filter((id) => Number.isInteger(id) && id > 0) });
  revalidatePath("/seguridad/responsabilidades");
  revalidatePath("/seguridad/permisos");
}

export async function updateResponsibilityAction(form: FormData) {
  const actorId = await requireUser();
  await updateInstitutionalResponsibility({ actorId, institutionId: numberField(form, "institutionId"), responsibilityId: numberField(form, "responsibilityId"), code: String(form.get("code") ?? ""), name: String(form.get("name") ?? ""), description: String(form.get("description") ?? ""), isActive: String(form.get("isActive")) === "true" });
  revalidatePath("/seguridad/responsabilidades");
  revalidatePath("/seguridad/permisos");
}

export async function syncResponsibilityPermissionsAction(form: FormData) {
  const actorId = await requireUser();
  await syncResponsibilityPermissions({ actorId, institutionId: numberField(form, "institutionId"), responsibilityId: numberField(form, "responsibilityId"), permissionIds: form.getAll("permissionId").map(Number).filter((id) => Number.isInteger(id) && id > 0) });
  revalidatePath("/seguridad/responsabilidades");
  revalidatePath("/seguridad/permisos");
  revalidatePath("/seguridad");
}

export async function syncProfileResponsibilitiesAction(form: FormData) {
  const actorId = await requireUser();
  await syncProfileResponsibilities({ actorId, institutionId: numberField(form, "institutionId"), profileId: numberField(form, "profileId"), responsibilityIds: form.getAll("responsibilityId").map(Number).filter((id) => Number.isInteger(id) && id > 0) });
  revalidatePath("/seguridad/perfiles");
  revalidatePath("/seguridad/usuarios");
  revalidatePath("/seguridad");
}
