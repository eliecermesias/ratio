import { MoodleAcademicScope, MoodleConnectionStatus } from "../../generated/prisma/enums.ts";
import { prisma } from "../prisma.ts";
import { secretStoreFromEnvironment } from "../security/secret-store.ts";
import { canAccessMoodleInstitution } from "./access.ts";
import type { MoodleAdapter } from "./adapter";

export class MoodleAccessError extends Error {
  readonly code: "CONTEXT_REQUIRED" | "FORBIDDEN" | "NOT_FOUND" | "INCOMPATIBLE_SCOPE" | "NO_CAPABILITY";
  constructor(code: "CONTEXT_REQUIRED" | "FORBIDDEN" | "NOT_FOUND" | "INCOMPATIBLE_SCOPE" | "NO_CAPABILITY") { super(code); this.code = code; }
}

export async function authorizedInstitution(userId: number, institutionId: number) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { accountMode: true, corporateInstitutionId: true, institutionMemberships: { where: { institutionId, isActive: true, isArchived: false, institution: { isEnabled: true, officialStatus: "ACTIVE" } }, select: { institutionId: true } }, corporateInstitution: { select: { isEnabled: true, officialStatus: true } } } });
  if (!canAccessMoodleInstitution(user, institutionId)) throw new MoodleAccessError("FORBIDDEN");
}

export async function getVisibleMoodleInstances(userId: number, institutionId: number) {
  await authorizedInstitution(userId, institutionId);
  return prisma.moodleInstance.findMany({ where: { institutionId, status: "ENABLED" }, orderBy: { name: "asc" }, select: { id: true, institutionId: true, name: true, canonicalUrl: true, version: true, authMode: true, academicScope: true, capabilities: true } });
}

export async function saveMoodleCredential(userId: number, institutionId: number, instanceId: number, credential: string, identity: { remoteUserId: string; displayLabel?: string }, expiresAt?: Date, capabilities: string[] = ["siteInfo", "listCourses"]) {
  await authorizedInstitution(userId, institutionId);
  const instance = await prisma.moodleInstance.findFirst({ where: { id: instanceId, institutionId, status: "ENABLED", authMode: { in: ["OAUTH2", "WEB_SERVICE"] } } });
  if (!instance || !credential) throw new MoodleAccessError("NOT_FOUND");
  const store = secretStoreFromEnvironment();
  const encrypted = store.encrypt(credential, { ownerId: String(userId), purpose: `moodle:${instanceId}` });
  return prisma.$transaction(async (tx) => {
    const previous = await tx.moodleUserConnection.findUnique({ where: { userId_instanceId: { userId, instanceId } }, select: { id: true, secretId: true } });
    await tx.moodleInstance.update({ where: { id: instanceId }, data: { capabilities } });
    const secret = await tx.secretEnvelope.create({ data: { ownerId: userId, purpose: `moodle:${instanceId}`, ciphertext: new Uint8Array(encrypted.ciphertext), iv: new Uint8Array(encrypted.iv), authTag: new Uint8Array(encrypted.authTag), keyVersion: encrypted.keyVersion } });
    const connection = await tx.moodleUserConnection.upsert({ where: { userId_instanceId: { userId, instanceId } }, create: { userId, institutionId, instanceId, secretId: secret.id, remoteUserId: identity.remoteUserId, displayLabel: identity.displayLabel, status: MoodleConnectionStatus.CONNECTED, capabilities, verifiedAt: new Date(), expiresAt }, update: { institutionId, secretId: secret.id, remoteUserId: identity.remoteUserId, displayLabel: identity.displayLabel, status: MoodleConnectionStatus.CONNECTED, capabilities, verifiedAt: new Date(), expiresAt, revokedAt: null } });
    if (previous?.secretId) await tx.secretEnvelope.delete({ where: { id: previous.secretId } });
    await tx.auditEvent.create({ data: { actorId: userId, institutionId, action: "MOODLE_CONNECTION_SAVED", resourceType: "MoodleUserConnection", resourceId: String(connection.id), result: "SUCCESS", changes: { instanceId, authMode: instance.authMode } } });
    return { id: connection.id, status: connection.status, displayLabel: connection.displayLabel, verifiedAt: connection.verifiedAt };
  });
}

export async function revokeMoodleConnection(userId: number, connectionId: number) {
  const connection = await prisma.moodleUserConnection.findFirst({ where: { id: connectionId, userId, revokedAt: null }, select: { id: true, institutionId: true, secretId: true } });
  if (!connection) throw new MoodleAccessError("NOT_FOUND");
  await authorizedInstitution(userId, connection.institutionId);
  return prisma.$transaction(async (tx) => {
    const revoked = await tx.moodleUserConnection.update({ where: { id: connection.id }, data: { status: MoodleConnectionStatus.REVOKED, revokedAt: new Date(), secretId: null } });
    if (connection.secretId) await tx.secretEnvelope.delete({ where: { id: connection.secretId } });
    await tx.auditEvent.create({ data: { actorId: userId, institutionId: connection.institutionId, action: "MOODLE_CONNECTION_REVOKED", resourceType: "MoodleUserConnection", resourceId: String(connection.id), result: "SUCCESS", changes: {} } });
    return { id: revoked.id, status: revoked.status };
  });
}

export async function syncMoodleCourses(userId: number, connectionId: number, adapter: MoodleAdapter) {
  const connection = await prisma.moodleUserConnection.findFirst({ where: { id: connectionId, userId, status: "CONNECTED", revokedAt: null }, select: { id: true, institutionId: true, instanceId: true, secretId: true, instance: { select: { academicScope: true } } } });
  if (!connection) throw new MoodleAccessError("NOT_FOUND");
  await authorizedInstitution(userId, connection.institutionId);
  if (!adapter.capabilities.has("listCourses")) throw new MoodleAccessError("NO_CAPABILITY");
  const courses = await adapter.listCourses();
  if (courses.length > 1000) throw new MoodleAccessError("NO_CAPABILITY");
  const now = new Date();
  await prisma.$transaction(async (tx) => {
    for (const course of courses) {
      const safeUrl = course.url ? new URL(course.url) : null;
      const instance = await tx.moodleInstance.findUniqueOrThrow({ where: { id: connection.instanceId }, select: { canonicalUrl: true } });
      const origin = new URL(instance.canonicalUrl);
      const canonicalUrl = safeUrl && safeUrl.protocol === "https:" && safeUrl.origin === origin.origin ? safeUrl.toString() : null;
      await tx.moodleCourse.upsert({ where: { connectionId_remoteId: { connectionId, remoteId: course.id } }, create: { instanceId: connection.instanceId, connectionId, remoteId: course.id, remoteCode: course.remoteCode?.slice(0, 100) ?? null, name: course.name.slice(0, 255), shortName: course.shortName?.slice(0, 100), canonicalUrl, isAvailable: course.visible, lastSeenAt: now }, update: { name: course.name.slice(0, 255), remoteCode: course.remoteCode?.slice(0, 100) ?? null, shortName: course.shortName?.slice(0, 100), canonicalUrl, isAvailable: course.visible, lastSeenAt: now } });
    }
    await tx.moodleCourse.updateMany({ where: { connectionId, lastSeenAt: { lt: now } }, data: { isAvailable: false } });
    await tx.moodleUserConnection.update({ where: { id: connectionId }, data: { lastSyncAt: now } });
    await tx.auditEvent.create({ data: { actorId: userId, institutionId: connection.institutionId, action: "MOODLE_COURSES_SYNCED", resourceType: "MoodleUserConnection", resourceId: String(connectionId), result: "SUCCESS", changes: { count: courses.length, scope: connection.instance.academicScope } } });
  });
  return { count: courses.length, synchronizedAt: now };
}

function compatible(scope: MoodleAcademicScope, academicLevel: string) {
  const value = academicLevel.toLocaleLowerCase("es");
  if (scope === "SHARED" || scope === "OTHER") return true;
  if (scope === "UNDERGRADUATE") return value.includes("pregrado") || value.includes("tecnol") || value.includes("universitari");
  return value.includes("posgrado") || value.includes("especial") || value.includes("maestr") || value.includes("doctor");
}

export async function linkMoodleCourse(userId: number, connectionId: number, courseId: number, programId: number) {
  const connection = await prisma.moodleUserConnection.findFirst({ where: { id: connectionId, userId, status: "CONNECTED", revokedAt: null }, select: { id: true, institutionId: true, instance: { select: { academicScope: true } } } });
  if (!connection) throw new MoodleAccessError("NOT_FOUND");
  await authorizedInstitution(userId, connection.institutionId);
  const [course, program] = await Promise.all([prisma.moodleCourse.findFirst({ where: { id: courseId, connectionId, isAvailable: true }, select: { id: true } }), prisma.academicProgramCatalogEntry.findFirst({ where: { id: programId, institutionId: connection.institutionId, isEnabled: true, officialStatus: "ACTIVE" }, select: { id: true, academicLevel: true } })]);
  if (!course || !program) throw new MoodleAccessError("NOT_FOUND");
  if (!compatible(connection.instance.academicScope, program.academicLevel)) throw new MoodleAccessError("INCOMPATIBLE_SCOPE");
  return prisma.$transaction(async (tx) => {
    const link = await tx.moodleCourseProgramLink.upsert({ where: { courseId_programId: { courseId, programId } }, create: { courseId, programId, linkedById: userId }, update: { linkedById: userId, linkedAt: new Date() } });
    await tx.auditEvent.create({ data: { actorId: userId, institutionId: connection.institutionId, action: "MOODLE_COURSE_LINKED", resourceType: "MoodleCourseProgramLink", resourceId: String(link.id), result: "SUCCESS", changes: { courseId, programId } } });
    return link;
  });
}

export async function recordMoodleFailure(userId: number, institutionId: number, operation: "CONNECT" | "REVOKE" | "SYNC" | "LINK", code: string) {
  try { await authorizedInstitution(userId, institutionId); } catch { return; }
  const safeCode = /^[A-Z_]{1,40}$/.test(code) ? code : "OPERATION_FAILED";
  await prisma.auditEvent.create({ data: { actorId: userId, institutionId, action: `MOODLE_${operation}_FAILED`, resourceType: "MoodleIntegration", result: "ERROR", changes: { code: safeCode } } });
}
