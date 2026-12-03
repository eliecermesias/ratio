"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/catalog/access";
import { prisma } from "@/lib/prisma";
import {
  SettingsValidationError,
  updateOwnAccessibility,
  updateOwnNotifications,
  updateOwnPreferences,
} from "@/lib/settings/service";
import { AccountSecurityError, changeOwnPassword } from "@/lib/settings/security";
import { UserColorScheme, UserInterfaceDensity } from "@/generated/prisma/enums";

export type SettingsActionResult = { ok: true } | { ok: false; code: string };

const value = (formData: FormData, key: string) =>
  String(formData.get(key) ?? "").trim();
const checked = (formData: FormData, key: string) =>
  formData.get(key) === "on" || formData.get(key) === "true";

async function execute(
  operation: (userId: number) => Promise<void>,
): Promise<SettingsActionResult> {
  const userId = await requireUser();
  try {
    await operation(userId);
    revalidatePath("/configuracion", "layout");
    return { ok: true };
  } catch (error) {
    if (error instanceof SettingsValidationError) {
      return { ok: false, code: error.code };
    }
    return { ok: false, code: "SETTINGS_SAVE_FAILED" };
  }
}

export async function updateProfileAction(_state: SettingsActionResult, formData: FormData) {
  const userId = await requireUser();
  const name = value(formData, "name");
  const phone = value(formData, "phone");
  const rawCvlacUrl = value(formData, "cvlacUrl");
  const profession = value(formData, "profession");
  const knowledgeAreas = formData.getAll("knowledgeAreas").filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter(Boolean);
  if (name.length < 2 || name.length > 80) return { ok: false, code: "PROFILE_NAME_INVALID" } as const;
  const digits = phone.replace(/\D/g, "");
  if (phone && (!/^[+\d\s().-]+$/.test(phone) || digits.length < 7 || digits.length > 15)) return { ok: false, code: "PROFILE_PHONE_INVALID" } as const;
  if (profession.length > 120) return { ok: false, code: "PROFILE_PROFESSION_INVALID" } as const;
  let cvlacUrl: string | null = null;
  if (rawCvlacUrl) {
    try {
      const parsed = new URL(rawCvlacUrl);
      if (parsed.protocol !== "https:" || parsed.hostname !== "scienti.minciencias.gov.co" || !parsed.pathname.toLowerCase().startsWith("/cvlac/") || parsed.username || parsed.password) return { ok: false, code: "PROFILE_CVLAC_INVALID" } as const;
      cvlacUrl = parsed.toString();
    } catch { return { ok: false, code: "PROFILE_CVLAC_INVALID" } as const; }
  }
  if (new Set(knowledgeAreas).size !== knowledgeAreas.length || knowledgeAreas.length > 12) return { ok: false, code: "PROFILE_AREAS_INVALID" } as const;
  const catalogAreas = await prisma.academicProgramCatalogEntry.findMany({ where: { cineBroadField: { not: null }, officialStatus: "ACTIVE" }, distinct: ["cineBroadField"], select: { cineBroadField: true } });
  const availableAreas = new Set(catalogAreas.flatMap(({ cineBroadField }) => cineBroadField ? [cineBroadField] : []));
  if (knowledgeAreas.some((area) => !availableAreas.has(area))) return { ok: false, code: "PROFILE_AREAS_INVALID" } as const;
  try {
    await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: userId }, data: { name } });
      await tx.userProfile.upsert({ where: { userId }, create: { userId, phone: phone || null, cvlacUrl, profession: profession || null, knowledgeAreas }, update: { phone: phone || null, cvlacUrl, profession: profession || null, knowledgeAreas } });
      await tx.auditEvent.create({ data: { actorId: userId, action: "PROFILE_UPDATED", resourceType: "UserProfile", resourceId: String(userId), result: "SUCCESS", changes: { nameChanged: true, phoneChanged: Boolean(phone), cvlacLinked: Boolean(cvlacUrl), professionChanged: Boolean(profession), knowledgeAreaCount: knowledgeAreas.length } } });
    });
    revalidatePath("/configuracion/perfil");
    return { ok: true } as const;
  } catch {
    return { ok: false, code: "SETTINGS_SAVE_FAILED" } as const;
  }
}

export async function updatePreferencesAction(formData: FormData) {
  const userId = await requireUser();
  const rawInstitutionId = value(formData, "preferredInstitutionId");
  const preferredInstitutionId = rawInstitutionId ? Number(rawInstitutionId) : null;
  if (preferredInstitutionId !== null && (!Number.isInteger(preferredInstitutionId) || preferredInstitutionId <= 0)) return { ok: false, code: "INSTITUTION_NOT_AVAILABLE" } as const;
  const account = await prisma.user.findUnique({ where: { id: userId }, select: { accountMode: true, corporateInstitutionId: true } });
  if (account?.accountMode === "CORPORATE" && preferredInstitutionId && preferredInstitutionId !== account.corporateInstitutionId) return { ok: false, code: "CORPORATE_INSTITUTION_READ_ONLY" } as const;
  try {
    await updateOwnPreferences(prisma, userId, {
      locale: value(formData, "locale"),
      timezone: value(formData, "timezone"),
      preferredInstitutionId,
    });
    revalidatePath("/configuracion", "layout");
    return { ok: true } as const;
  } catch (error) {
    if (error instanceof SettingsValidationError) return { ok: false, code: error.code } as const;
    return { ok: false, code: "SETTINGS_SAVE_FAILED" } as const;
  }
}

export async function updateNotificationsAction(_state: SettingsActionResult, formData: FormData) {
  return execute((userId) =>
    updateOwnNotifications(prisma, userId, {
      academic: checked(formData, "academic"),
      email: checked(formData, "email"),
      digest: checked(formData, "digest"),
    }),
  );
}

export async function updateAccessibilityAction(_state: SettingsActionResult, formData: FormData) {
  return execute((userId) =>
    updateOwnAccessibility(prisma, userId, {
      highContrast: checked(formData, "highContrast"),
      reducedMotion: checked(formData, "reducedMotion"),
      density: value(formData, "density"),
    }),
  );
}

export async function updateAccessibilityPreference(field: string, value: string) {
  const userId = await requireUser();
  let updateData: { highContrast?: boolean; reducedMotion?: boolean; density?: UserInterfaceDensity; colorScheme?: UserColorScheme };
  if (field === "highContrast" && (value === "true" || value === "false")) updateData = { highContrast: value === "true" };
  else if (field === "reducedMotion" && (value === "true" || value === "false")) updateData = { reducedMotion: value === "true" };
  else if (field === "density" && (value === "COMFORTABLE" || value === "COMPACT")) updateData = { density: value as UserInterfaceDensity };
  else if (field === "colorScheme" && Object.values(UserColorScheme).includes(value as UserColorScheme)) updateData = { colorScheme: value as UserColorScheme };
  else return { ok: false as const, code: "INVALID_PREFERENCE" };
  try {
    await prisma.userPreference.upsert({ where: { userId }, create: { userId, ...updateData }, update: updateData });
    await prisma.auditEvent.create({ data: { actorId: userId, action: "ACCESSIBILITY_PREFERENCE_UPDATED", resourceType: "UserPreference", resourceId: String(userId), result: "SUCCESS", changes: { [field]: value } } });
    revalidatePath("/configuracion/accesibilidad");
    return { ok: true as const };
  } catch {
    return { ok: false as const, code: "SAVE_FAILED" };
  }
}

export async function changePasswordAction(formData: FormData) {
  const userId = await requireUser();
  try {
    await changeOwnPassword(
      prisma,
      userId,
      String(formData.get("currentPassword") ?? ""),
      String(formData.get("newPassword") ?? ""),
    );
    revalidatePath("/configuracion/cuenta-seguridad");
    return { ok: true } as const;
  } catch (error) {
    if (error instanceof AccountSecurityError) {
      return { ok: false, code: error.code } as const;
    }
    return { ok: false, code: "PASSWORD_CHANGE_FAILED" } as const;
  }
}

export async function linkOwnInstitutionAction(_state: SettingsActionResult, formData: FormData): Promise<SettingsActionResult> {
  const userId = await requireUser();
  const sniesCode = value(formData, "sniesCode");
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { accountMode: true } });
  if (user?.accountMode === "CORPORATE") return { ok: false, code: "CORPORATE_INSTITUTION_READ_ONLY" };
  const institution = await prisma.institution.findUnique({ where: { sniesCode }, select: { id: true, officialStatus: true, isEnabled: true } });
  if (!institution || institution.officialStatus !== "ACTIVE" || !institution.isEnabled) return { ok: false, code: "INSTITUTION_NOT_AVAILABLE" };
  await prisma.$transaction(async (tx) => {
    await tx.userInstitution.upsert({
      where: { userId_institutionId: { userId, institutionId: institution.id } },
      create: { userId, institutionId: institution.id, role: "DOCENTE", origin: "SELF_DECLARED" },
      update: { role: "DOCENTE", origin: "SELF_DECLARED", isActive: true, isArchived: false, endsAt: null },
    });
    await tx.auditEvent.create({ data: { actorId: userId, institutionId: institution.id, action: "SELF_INSTITUTION_LINKED", resourceType: "UserInstitution", resourceId: `${userId}:${institution.id}`, result: "SUCCESS" } });
  });
  revalidatePath("/configuracion/instituciones");
  return { ok: true };
}

export async function selectOwnInstitutionContextAction(_state: SettingsActionResult, formData: FormData): Promise<SettingsActionResult> {
  const userId = await requireUser();
  const institutionId = Number(value(formData, "institutionId"));
  if (!Number.isInteger(institutionId) || institutionId <= 0) return { ok: false, code: "INSTITUTION_NOT_AVAILABLE" };
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { accountMode: true, corporateInstitutionId: true } });
  if (!user) return { ok: false, code: "USER_NOT_FOUND" };
  if (user.accountMode === "CORPORATE" && user.corporateInstitutionId !== institutionId) return { ok: false, code: "CORPORATE_INSTITUTION_READ_ONLY" };
  const membership = await prisma.userInstitution.findFirst({ where: { userId, institutionId, isActive: true, isArchived: false }, select: { institution: { select: { officialStatus: true, isEnabled: true } } } });
  if (!membership || membership.institution.officialStatus !== "ACTIVE" || !membership.institution.isEnabled) return { ok: false, code: "INSTITUTION_MEMBERSHIP_REQUIRED" };
  await prisma.userActiveContext.upsert({ where: { userId }, create: { userId, activeInstitutionId: institutionId }, update: { activeInstitutionId: institutionId } });
  revalidatePath("/configuracion/instituciones");
  revalidatePath("/dashboard");
  return { ok: true };
}
