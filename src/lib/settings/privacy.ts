import { createHash, randomBytes } from "node:crypto";
import type { PrismaClient } from "../../generated/prisma/client.ts";

export class PrivacyActionError extends Error {
  readonly code: "EXPORT_UNAVAILABLE" | "ALREADY_DEACTIVATED" | "CONFIRMATION_REQUIRED";
  constructor(code: PrivacyActionError["code"]) { super(code); this.code = code; }
}

const EXPORT_TTL_MS = 15 * 60_000;
const ACCOUNT_RETENTION_YEARS = 5;
const hashToken = (value: string) => createHash("sha256").update(value).digest("hex");

export async function requestOwnPersonalDataExport(db: PrismaClient, userId: number) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + EXPORT_TTL_MS);
  await db.$transaction(async (tx) => {
    await tx.personalDataExport.updateMany({ where: { userId, downloadedAt: null, expiresAt: { lte: new Date() } }, data: { downloadedAt: new Date() } });
    await tx.personalDataExport.create({ data: { userId, tokenHash: hashToken(token), expiresAt } });
    await tx.auditEvent.create({ data: { actorId: userId, action: "PERSONAL_DATA_EXPORT_REQUESTED", resourceType: "PersonalDataExport", result: "SUCCESS", changes: { expiresInMinutes: 15, packageScope: "personal-data-only" } } });
  });
  return { token, expiresAt };
}

export async function consumeOwnPersonalDataExport(db: PrismaClient, input: { userId: number; token: string }) {
  const tokenHash = hashToken(input.token);
  return db.$transaction(async (tx) => {
    const now = new Date();
    const consumed = await tx.personalDataExport.updateMany({ where: { userId: input.userId, tokenHash, downloadedAt: null, expiresAt: { gt: now } }, data: { downloadedAt: now } });
    if (consumed.count !== 1) throw new PrivacyActionError("EXPORT_UNAVAILABLE");
    const user = await tx.user.findUnique({
      where: { id: input.userId },
      select: {
        id: true, name: true, email: true, emailVerified: true, deactivatedAt: true,
        preferences: { select: { locale: true, timezone: true, highContrast: true, reducedMotion: true, density: true, notificationPreferences: true } },
        accounts: { select: { provider: true, type: true } },
        institutionMemberships: { where: { isArchived: false }, select: { role: true, isActive: true, startsAt: true, endsAt: true, institution: { select: { officialName: true, sniesCode: true } } } },
      },
    });
    if (!user) throw new PrivacyActionError("EXPORT_UNAVAILABLE");
    await tx.auditEvent.create({ data: { actorId: input.userId, action: "PERSONAL_DATA_EXPORT_DOWNLOADED", resourceType: "PersonalDataExport", result: "SUCCESS", changes: { packageScope: "personal-data-only", categoryCount: 4 } } });
    return {
      exportedAt: now.toISOString(),
      scope: user.preferences?.locale === "en"
        ? "Personal data only. No passwords, authentication tokens, API keys, prompts, responses, or institutional academic artifacts are included."
        : "Solo datos personales. No incluye contraseñas, tokens de autenticación, claves API, prompts, respuestas ni artefactos académicos institucionales.",
      profile: { id: user.id, name: user.name, email: user.email, emailVerified: user.emailVerified },
      preferences: user.preferences,
      signInMethods: user.accounts.map(({ provider, type }) => ({ provider, type })),
      institutionAffiliations: user.institutionMemberships,
    };
  });
}

export async function deactivateOwnAccount(db: PrismaClient, userId: number, confirmed: boolean) {
  if (!confirmed) throw new PrivacyActionError("CONFIRMATION_REQUIRED");
  const now = new Date();
  const retentionUntil = new Date(now);
  retentionUntil.setUTCFullYear(retentionUntil.getUTCFullYear() + ACCOUNT_RETENTION_YEARS);
  return db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId }, select: { deactivatedAt: true } });
    if (!user) throw new PrivacyActionError("ALREADY_DEACTIVATED");
    if (user.deactivatedAt) throw new PrivacyActionError("ALREADY_DEACTIVATED");
    const ai = await tx.userAiConnection.findMany({ where: { userId }, select: { id: true } });
    const moodle = await tx.moodleUserConnection.findMany({ where: { userId }, select: { id: true } });
    await tx.userAiConnection.updateMany({ where: { userId }, data: { status: "REVOKED", revokedAt: now, secretId: null } });
    await tx.userMfaRecoveryCode.deleteMany({ where: { factor: { userId } } });
    await tx.userMfaFactor.updateMany({ where: { userId }, data: { status: "REVOKED", secretId: null } });
    await tx.moodleUserConnection.updateMany({ where: { userId }, data: { status: "REVOKED", revokedAt: now, secretId: null } });
    await tx.secretEnvelope.deleteMany({ where: { ownerId: userId } });
    await tx.userAuthSession.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: now } });
    await tx.passwordRecoveryToken.updateMany({ where: { userId, consumedAt: null }, data: { consumedAt: now } });
    await tx.account.updateMany({ where: { userId }, data: { access_token: null, refresh_token: null, id_token: null, session_state: null } });
    await tx.user.update({ where: { id: userId }, data: { deactivatedAt: now, defaultAiConnectionId: null, fallbackAiConnectionId: null } });
    await tx.personalDataExport.updateMany({ where: { userId, downloadedAt: null }, data: { downloadedAt: now } });
    await tx.auditEvent.create({ data: { actorId: userId, action: "PERSONAL_ACCOUNT_DEACTIVATED", resourceType: "User", resourceId: String(userId), result: "SUCCESS", changes: { sessionsRevoked: true, aiConnectionsRevoked: ai.length, moodleConnectionsRevoked: moodle.length, externalTokensRemoved: true, retainedAcademicAndAuditDataUntil: retentionUntil.toISOString(), retentionYears: ACCOUNT_RETENTION_YEARS } } });
    return { deactivatedAt: now, retainedDataUntil: retentionUntil };
  });
}
