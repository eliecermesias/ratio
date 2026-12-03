import type { PrismaClient } from "../../generated/prisma/client.ts";
import { verifyPassword } from "../password-core.ts";
import { generateRecoveryCodes, generateTotpSecret, hashRecoveryCode, totpProvisioningUri, verifyTotpCode } from "../auth/totp.ts";
import { secretStoreFromEnvironment } from "../security/secret-store.ts";

export class MfaError extends Error {
  readonly code: "INVALID_CODE" | "NOT_CONFIGURED" | "AUTH_REQUIRED" | "PASSWORD_REQUIRED" | "RECENT_AUTH_REQUIRED";
  constructor(code: MfaError["code"]) { super(code); this.code = code; }
}

const TOTP_PURPOSE = "user:mfa:totp";
export const RECENT_AUTH_WINDOW_MS = 5 * 60_000;

function prismaBytes(value: Uint8Array): Uint8Array<ArrayBuffer> {
  const copy = new Uint8Array(value.byteLength);
  copy.set(value);
  return copy;
}

export async function beginTotpEnrollment(db: PrismaClient, userId: number) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { email: true } });
  if (!user) throw new MfaError("AUTH_REQUIRED");
  const secretValue = generateTotpSecret();
  const encrypted = secretStoreFromEnvironment().encrypt(secretValue, { ownerId: String(userId), purpose: TOTP_PURPOSE });
  await db.$transaction(async (tx) => {
    const current = await tx.userMfaFactor.findUnique({ where: { userId }, select: { id: true, secretId: true, enabledAt: true } });
    if (current?.enabledAt) throw new MfaError("NOT_CONFIGURED");
    const secret = await tx.secretEnvelope.create({ data: { ownerId: userId, purpose: TOTP_PURPOSE, keyVersion: encrypted.keyVersion, ciphertext: prismaBytes(encrypted.ciphertext), iv: prismaBytes(encrypted.iv), authTag: prismaBytes(encrypted.authTag) } });
    await tx.userMfaFactor.upsert({
      where: { userId },
      create: { userId, method: "TOTP", status: "PENDING", secretId: secret.id },
      update: { method: "TOTP", status: "PENDING", secretId: secret.id, enabledAt: null, credentialId: null, publicKey: null, signCount: 0 },
    });
    if (current?.secretId) await tx.secretEnvelope.deleteMany({ where: { id: current.secretId, ownerId: userId } });
  });
  return { secret: secretValue, provisioningUri: totpProvisioningUri({ secret: secretValue, account: user.email ?? String(userId) }) };
}

export async function confirmTotpEnrollment(db: PrismaClient, userId: number, sessionId: string, code: string) {
  const factor = await db.userMfaFactor.findUnique({ where: { userId }, include: { secret: true } });
  if (!factor || factor.method !== "TOTP" || factor.status !== "PENDING" || !factor.secret) throw new MfaError("NOT_CONFIGURED");
  const secretValue = secretStoreFromEnvironment().decrypt(factor.secret, { ownerId: String(userId), purpose: TOTP_PURPOSE });
  if (!verifyTotpCode(secretValue, code)) throw new MfaError("INVALID_CODE");
  const recovery = generateRecoveryCodes();
  await db.$transaction(async (tx) => {
    await tx.userMfaFactor.update({ where: { id: factor.id }, data: { status: "ENABLED", enabledAt: new Date() } });
    await tx.userMfaRecoveryCode.deleteMany({ where: { factorId: factor.id } });
    await tx.userMfaRecoveryCode.createMany({ data: recovery.hashes.map((codeHash) => ({ factorId: factor.id, codeHash })) });
    await tx.userAuthSession.updateMany({ where: { userId, sessionId, revokedAt: null, expiresAt: { gt: new Date() } }, data: { recentAuthAt: new Date() } });
    await tx.auditEvent.create({ data: { actorId: userId, action: "MFA_TOTP_ENABLED", resourceType: "UserMfaFactor", resourceId: String(factor.id), result: "SUCCESS", changes: { method: "TOTP", recoveryCodeCount: recovery.codes.length } } });
  });
  return recovery.codes;
}

export async function verifyMfaChallenge(db: PrismaClient, input: { userId: number; sessionId: string; code: string }) {
  if (!input.userId || !input.sessionId) throw new MfaError("AUTH_REQUIRED");
  const factor = await db.userMfaFactor.findFirst({ where: { userId: input.userId, status: "ENABLED" }, include: { secret: true } });
  if (!factor) throw new MfaError("NOT_CONFIGURED");
  let accepted = false;
  if (factor.method === "TOTP" && factor.secret) {
    const secretValue = secretStoreFromEnvironment().decrypt(factor.secret, { ownerId: String(input.userId), purpose: TOTP_PURPOSE });
    accepted = verifyTotpCode(secretValue, input.code);
  }
  if (!accepted) {
    const codeHash = hashRecoveryCode(input.code);
    const used = await db.userMfaRecoveryCode.updateMany({ where: { factorId: factor.id, codeHash, consumedAt: null }, data: { consumedAt: new Date() } });
    accepted = used.count === 1;
  }
  if (!accepted) throw new MfaError("INVALID_CODE");
  const now = new Date();
  const updated = await db.userAuthSession.updateMany({ where: { sessionId: input.sessionId, userId: input.userId, revokedAt: null, expiresAt: { gt: now } }, data: { recentAuthAt: now } });
  if (updated.count !== 1) throw new MfaError("AUTH_REQUIRED");
  await db.auditEvent.create({ data: { actorId: input.userId, action: "MFA_CHALLENGE_VERIFIED", resourceType: "UserAuthSession", result: "SUCCESS", changes: { method: "TOTP_OR_RECOVERY_CODE" } } });
}

export async function verifyPasswordStepUp(db: PrismaClient, input: { userId: number; sessionId: string; password: string }) {
  if (!input.userId || !input.sessionId) throw new MfaError("AUTH_REQUIRED");
  const factor = await db.userMfaFactor.findFirst({ where: { userId: input.userId, status: "ENABLED" }, select: { id: true } });
  if (factor) throw new MfaError("PASSWORD_REQUIRED");
  const user = await db.user.findUnique({ where: { id: input.userId }, select: { passwordHash: true } });
  if (!user?.passwordHash || !verifyPassword(input.password, user.passwordHash)) throw new MfaError("INVALID_CODE");
  const now = new Date();
  const updated = await db.userAuthSession.updateMany({ where: { sessionId: input.sessionId, userId: input.userId, revokedAt: null, expiresAt: { gt: now } }, data: { recentAuthAt: now } });
  if (updated.count !== 1) throw new MfaError("AUTH_REQUIRED");
  await db.auditEvent.create({ data: { actorId: input.userId, action: "PASSWORD_STEP_UP_VERIFIED", resourceType: "UserAuthSession", result: "SUCCESS", changes: { method: "PASSWORD" } } });
}

export async function requireRecentAuthentication(db: PrismaClient, input: { userId: number; sessionId: string }) {
  const session = await db.userAuthSession.findFirst({ where: { userId: input.userId, sessionId: input.sessionId, revokedAt: null, expiresAt: { gt: new Date() } }, select: { recentAuthAt: true } });
  if (!session || Date.now() - session.recentAuthAt.getTime() > RECENT_AUTH_WINDOW_MS) throw new MfaError("RECENT_AUTH_REQUIRED");
}

export async function disableTotp(db: PrismaClient, input: { userId: number; code: string }) {
  const factor = await db.userMfaFactor.findFirst({ where: { userId: input.userId, method: "TOTP", status: "ENABLED" }, include: { secret: true } });
  if (!factor || !factor.secret) throw new MfaError("NOT_CONFIGURED");
  const value = secretStoreFromEnvironment().decrypt(factor.secret, { ownerId: String(input.userId), purpose: TOTP_PURPOSE });
  if (!verifyTotpCode(value, input.code)) throw new MfaError("INVALID_CODE");
  await db.$transaction(async (tx) => {
    await tx.userMfaRecoveryCode.deleteMany({ where: { factorId: factor.id } });
    await tx.userMfaFactor.delete({ where: { id: factor.id } });
    if (factor.secretId) await tx.secretEnvelope.deleteMany({ where: { id: factor.secretId, ownerId: input.userId } });
    await tx.auditEvent.create({ data: { actorId: input.userId, action: "MFA_TOTP_DISABLED", resourceType: "UserMfaFactor", resourceId: String(factor.id), result: "SUCCESS", changes: { method: "TOTP" } } });
  });
}

