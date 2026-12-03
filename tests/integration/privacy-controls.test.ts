import "dotenv/config";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client.ts";
import { consumeOwnPersonalDataExport, deactivateOwnAccount, PrivacyActionError, requestOwnPersonalDataExport } from "../../src/lib/settings/privacy.ts";

const connectionString = process.env.DATABASE_URL;
const prisma = connectionString ? new PrismaClient({ adapter: new PrismaPg({ connectionString }) }) : undefined;

test("la exportación es personal, limitada, expira y se consume una sola vez", { skip: !prisma }, async (t) => {
  const db = prisma!;
  const suffix = Date.now();
  const user = await db.user.create({ data: { email: `export-${suffix}@example.test`, name: "Titular", passwordHash: "never-export-this" } });
  t.after(async () => { await db.auditEvent.deleteMany({ where: { actorId: user.id } }); await db.user.deleteMany({ where: { id: user.id } }); await db.$disconnect(); });

  const request = await requestOwnPersonalDataExport(db, user.id);
  assert.ok(request.expiresAt.getTime() - Date.now() <= 15 * 60_000);
  const payload = await consumeOwnPersonalDataExport(db, { userId: user.id, token: request.token });
  const json = JSON.stringify(payload);
  assert.match(json, /Titular/);
  assert.doesNotMatch(json, /never-export-this|access_token|refresh_token|secret|passwordHash/);
  await assert.rejects(() => consumeOwnPersonalDataExport(db, { userId: user.id, token: request.token }), (error) => error instanceof PrivacyActionError && error.code === "EXPORT_UNAVAILABLE");

  const expired = await requestOwnPersonalDataExport(db, user.id);
  await db.personalDataExport.update({ where: { tokenHash: createHash("sha256").update(expired.token).digest("hex") }, data: { expiresAt: new Date(Date.now() - 1) } });
  await assert.rejects(() => consumeOwnPersonalDataExport(db, { userId: user.id, token: expired.token }), (error) => error instanceof PrivacyActionError && error.code === "EXPORT_UNAVAILABLE");
});

test("desactivar revoca sesiones, conexiones, secretos y tokens; registra retención de cinco años", { skip: !prisma }, async (t) => {
  const db = prisma!;
  const suffix = Date.now();
  const user = await db.user.create({ data: { email: `deactivate-${suffix}@example.test` } });
  const secret = await db.secretEnvelope.create({ data: { ownerId: user.id, purpose: "ai:OPENAI", keyVersion: "test", ciphertext: new Uint8Array([1]), iv: new Uint8Array([2]), authTag: new Uint8Array([3]) } });
  const definition = await db.aiProviderDefinition.findUniqueOrThrow({ where: { kind: "OPENAI" } });
  const connection = await db.userAiConnection.create({ data: { userId: user.id, providerDefinitionId: definition.id, authMethod: "API_KEY", status: "AVAILABLE", secretId: secret.id, capabilities: { models: ["test"] } } });
  await db.user.update({ where: { id: user.id }, data: { defaultAiConnectionId: connection.id } });
  await db.userAuthSession.create({ data: { sessionId: `privacy-session-${suffix}`, userId: user.id, expiresAt: new Date(Date.now() + 60_000) } });
  await db.account.create({ data: { userId: user.id, type: "oauth", provider: "microsoft-entra-id", providerAccountId: `privacy-provider-${suffix}`, access_token: "external-access-token", refresh_token: "external-refresh-token", id_token: "external-id-token" } });
  t.after(async () => { await db.auditEvent.deleteMany({ where: { actorId: user.id } }); await db.user.deleteMany({ where: { id: user.id } }); await db.$disconnect(); });

  await assert.rejects(() => deactivateOwnAccount(db, user.id, false), (error) => error instanceof PrivacyActionError && error.code === "CONFIRMATION_REQUIRED");
  const result = await deactivateOwnAccount(db, user.id, true);
  assert.equal(result.retainedDataUntil.getUTCFullYear(), result.deactivatedAt.getUTCFullYear() + 5);
  const saved = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { deactivatedAt: true, defaultAiConnectionId: true, authSessions: { select: { revokedAt: true } }, aiConnections: { select: { status: true, secretId: true } }, accounts: { select: { access_token: true, refresh_token: true, id_token: true } } } });
  assert.ok(saved.deactivatedAt);
  assert.equal(saved.defaultAiConnectionId, null);
  assert.ok(saved.authSessions[0]?.revokedAt);
  assert.equal(saved.aiConnections[0]?.status, "REVOKED");
  assert.equal(saved.aiConnections[0]?.secretId, null);
  assert.equal(saved.accounts[0]?.access_token, null);
  assert.equal(saved.accounts[0]?.refresh_token, null);
  assert.equal(saved.accounts[0]?.id_token, null);
  assert.equal(await db.secretEnvelope.count({ where: { ownerId: user.id } }), 0);
  const audit = await db.auditEvent.findFirstOrThrow({ where: { actorId: user.id, action: "PERSONAL_ACCOUNT_DEACTIVATED" }, select: { changes: true } });
  assert.equal(JSON.stringify(audit.changes).includes("external-access-token"), false);
});
