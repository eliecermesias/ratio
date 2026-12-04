"use server";

import { revalidatePath } from "next/cache";
import { MoodleAcademicScope, MoodleInstanceStatus } from "@/generated/prisma/enums";
import { isSuperadmin, requireSuperadmin, requireUser } from "@/lib/catalog/access";
import { prisma } from "@/lib/prisma";
import { canManageMoodleInstitution } from "@/lib/moodle/access";

export type MoodleActionState = { error?: string; ok?: string };

export async function addMoodleInstance(_state: MoodleActionState, formData: FormData): Promise<MoodleActionState> {
  const actorId = await requireUser();
  const globalAdmin = await isSuperadmin(actorId);
  const institutionId = Number(formData.get("institutionId"));
  const name = String(formData.get("name") ?? "").trim();
  const rawUrl = String(formData.get("canonicalUrl") ?? "").trim();
  const academicScope = String(formData.get("academicScope") ?? "");
  const authMode = String(formData.get("authMode") ?? "LINK_ONLY");
  if (!Number.isInteger(institutionId) || institutionId <= 0 || name.length < 2 || name.length > 100 || !Object.values(MoodleAcademicScope).includes(academicScope as MoodleAcademicScope) || !["WEB_SERVICE", "LINK_ONLY"].includes(authMode)) return { error: "invalidInput" };
  const allowed = await prisma.user.findUnique({ where: { id: actorId }, select: { accountMode: true, corporateInstitutionId: true, institutionMemberships: { where: { institutionId, isActive: true, isArchived: false, institution: { isEnabled: true, officialStatus: "ACTIVE" } }, select: { id: true, canManageMoodle: true } }, corporateInstitution: { select: { isEnabled: true, officialStatus: true } } } });
  const institutionManager = allowed?.institutionMemberships.find((membership) => membership.canManageMoodle);
  if (!canManageMoodleInstitution(globalAdmin, institutionManager)) return { error: "institutionRequired" };
  let url: URL;
  try { url = new URL(rawUrl); } catch { return { error: "invalidUrl" }; }
  if (url.protocol !== "https:" || url.username || url.password || url.hash) return { error: "invalidUrl" };
  url.pathname = url.pathname.replace(/\/+$/, "") || "/";
  url.search = "";
  try {
    await prisma.$transaction(async (tx) => {
      const instance = await tx.moodleInstance.create({ data: { institutionId, name, canonicalUrl: url.toString().replace(/\/$/, ""), academicScope: academicScope as MoodleAcademicScope, authMode: authMode as "WEB_SERVICE" | "LINK_ONLY", status: MoodleInstanceStatus.ENABLED } });
      await tx.auditEvent.create({ data: { actorId, institutionId, action: "MOODLE_INSTANCE_REGISTERED", resourceType: "MoodleInstance", resourceId: String(instance.id), result: "SUCCESS", changes: { name, canonicalUrl: instance.canonicalUrl, academicScope, authMode } } });
    });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return { error: "duplicateUrl" };
    return { error: "saveFailed" };
  }
  revalidatePath("/configuracion/moodle-integraciones");
  return { ok: "instanceAdded" };
}

export async function connectMoodleWebService(_state: MoodleActionState, formData: FormData): Promise<MoodleActionState> {
  const userId = await requireUser();
  const institutionId = Number(formData.get("institutionId"));
  const instanceId = Number(formData.get("instanceId"));
  const token = String(formData.get("token") ?? "").trim();
  if (!Number.isInteger(institutionId) || !Number.isInteger(instanceId) || token.length < 8 || token.length > 2048) return { error: "invalidCredential" };
  try {
    const instance = await prisma.moodleInstance.findFirst({ where: { id: instanceId, institutionId, status: "ENABLED", authMode: "WEB_SERVICE" }, select: { canonicalUrl: true } });
    if (!instance) return { error: "instanceUnavailable" };
    const { assertSafeMoodleUrl, MoodleWebServiceAdapter } = await import("@/lib/moodle/adapter");
    const safeUrl = await assertSafeMoodleUrl(instance.canonicalUrl);
    const adapter = new MoodleWebServiceAdapter(safeUrl, token);
    const capabilities = await adapter.discoverCapabilities();
    const identity = await adapter.siteInfo();
    const { saveMoodleCredential } = await import("@/lib/moodle/service");
    await saveMoodleCredential(userId, institutionId, instanceId, token, { remoteUserId: identity.userId, displayLabel: identity.fullName }, undefined, [...capabilities]);
    revalidatePath("/configuracion/moodle-integraciones");
    return { ok: "connected" };
  } catch {
    try { const { recordMoodleFailure } = await import("@/lib/moodle/service"); await recordMoodleFailure(userId, institutionId, "CONNECT", "VERIFICATION_FAILED"); } catch { /* No se expone el error remoto. */ }
    return { error: "verificationFailed" };
  }
}

export async function disconnectMoodle(_state: MoodleActionState, formData: FormData): Promise<MoodleActionState> {
  const userId = await requireUser();
  const connectionId = Number(formData.get("connectionId"));
  if (!Number.isInteger(connectionId) || connectionId <= 0) return { error: "disconnectFailed" };
  try {
    const { revokeMoodleConnection } = await import("@/lib/moodle/service");
    await revokeMoodleConnection(userId, connectionId);
    revalidatePath("/configuracion/moodle-integraciones");
    return { ok: "disconnected" };
  } catch {
    const connection = await prisma.moodleUserConnection.findFirst({ where: { id: connectionId, userId }, select: { institutionId: true } }).catch(() => null);
    if (connection) try { const { recordMoodleFailure } = await import("@/lib/moodle/service"); await recordMoodleFailure(userId, connection.institutionId, "REVOKE", "REVOKE_FAILED"); } catch { /* No se escribe información sensible en la auditoría. */ }
    return { error: "disconnectFailed" };
  }
}

export async function syncMyMoodleCourses(_state: MoodleActionState, formData: FormData): Promise<MoodleActionState> {
  const userId = await requireUser();
  const connectionId = Number(formData.get("connectionId"));
  if (!Number.isInteger(connectionId) || connectionId <= 0) return { error: "syncFailed" };
  try {
    const connection = await prisma.moodleUserConnection.findFirst({ where: { id: connectionId, userId, status: "CONNECTED", revokedAt: null }, select: { institutionId: true, instanceId: true, secret: { select: { ownerId: true, purpose: true, ciphertext: true, iv: true, authTag: true, keyVersion: true } }, instance: { select: { canonicalUrl: true } } } });
    if (!connection?.secret || connection.secret.ownerId !== userId || connection.secret.purpose !== `moodle:${connection.instanceId}`) return { error: "syncFailed" };
    const { secretStoreFromEnvironment } = await import("@/lib/security/secret-store");
    const token = secretStoreFromEnvironment().decrypt({ ciphertext: connection.secret.ciphertext, iv: connection.secret.iv, authTag: connection.secret.authTag, keyVersion: connection.secret.keyVersion }, { ownerId: String(userId), purpose: connection.secret.purpose });
    const { assertSafeMoodleUrl, MoodleWebServiceAdapter } = await import("@/lib/moodle/adapter");
    const adapter = new MoodleWebServiceAdapter(await assertSafeMoodleUrl(connection.instance.canonicalUrl), token);
    const { syncMoodleCourses } = await import("@/lib/moodle/service");
    await syncMoodleCourses(userId, connectionId, adapter);
    revalidatePath("/configuracion/moodle-integraciones");
    return { ok: "coursesSynchronized" };
  } catch {
    const connection = await prisma.moodleUserConnection.findFirst({ where: { id: connectionId, userId }, select: { institutionId: true } }).catch(() => null);
    if (connection) try { const { recordMoodleFailure } = await import("@/lib/moodle/service"); await recordMoodleFailure(userId, connection.institutionId, "SYNC", "SYNC_FAILED"); } catch { /* Solo se conserva el código permitido. */ }
    return { error: "syncFailed" };
  }
}

export async function linkMyMoodleCourse(_state: MoodleActionState, formData: FormData): Promise<MoodleActionState> {
  const userId = await requireUser();
  const connectionId = Number(formData.get("connectionId"));
  const courseId = Number(formData.get("courseId"));
  const programId = Number(formData.get("programId"));
  if (![connectionId, courseId, programId].every((value) => Number.isInteger(value) && value > 0)) return { error: "invalidLink" };
  try {
    const { linkMoodleCourse } = await import("@/lib/moodle/service");
    await linkMoodleCourse(userId, connectionId, courseId, programId);
    revalidatePath("/configuracion/moodle-integraciones");
    return { ok: "courseLinked" };
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "INCOMPATIBLE_SCOPE") {
      const connection = await prisma.moodleUserConnection.findFirst({ where: { id: connectionId, userId }, select: { institutionId: true } }).catch(() => null);
      if (connection) try { const { recordMoodleFailure } = await import("@/lib/moodle/service"); await recordMoodleFailure(userId, connection.institutionId, "LINK", "INCOMPATIBLE_SCOPE"); } catch { /* Se registra solo el código permitido. */ }
      return { error: "incompatibleProgram" };
    }
    const connection = await prisma.moodleUserConnection.findFirst({ where: { id: connectionId, userId }, select: { institutionId: true } }).catch(() => null);
    if (connection) try { const { recordMoodleFailure } = await import("@/lib/moodle/service"); await recordMoodleFailure(userId, connection.institutionId, "LINK", "LINK_FAILED"); } catch { /* Se omite cualquier detalle de la solicitud. */ }
    return { error: "invalidLink" };
  }
}


export async function updateMoodleManagerAccess(formData: FormData) {
  const actorId = await requireSuperadmin();
  const membershipId = Number(formData.get("membershipId"));
  const enabled = String(formData.get("enabled")) === "true";
  if (!Number.isInteger(membershipId) || membershipId <= 0) throw new Error("Membresía inválida.");
  const membership = await prisma.userInstitution.findFirst({ where: { id: membershipId, isActive: true, isArchived: false, institution: { isEnabled: true, officialStatus: "ACTIVE" } }, select: { id: true, institutionId: true, userId: true } });
  if (!membership) throw new Error("La vinculación institucional no está activa.");
  await prisma.$transaction(async (tx) => {
    await tx.userInstitution.update({ where: { id: membership.id }, data: { canManageMoodle: enabled } });
    await tx.auditEvent.create({ data: { actorId, institutionId: membership.institutionId, action: enabled ? "MOODLE_MANAGER_ENABLED" : "MOODLE_MANAGER_DISABLED", resourceType: "UserInstitution", resourceId: String(membership.id), result: "SUCCESS", changes: { targetUserId: membership.userId } } });
  });
  revalidatePath("/configuracion/moodle-integraciones");
}
