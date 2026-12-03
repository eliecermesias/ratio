import "dotenv/config";
import assert from "node:assert/strict";
import test from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client.ts";
import { totpAt } from "../../src/lib/auth/totp.ts";
import { beginTotpEnrollment, confirmTotpEnrollment, disableTotp, MfaError, requireRecentAuthentication, verifyMfaChallenge } from "../../src/lib/settings/mfa.ts";

const connectionString = process.env.DATABASE_URL;
const prisma = connectionString ? new PrismaClient({ adapter: new PrismaPg({ connectionString }) }) : undefined;

test("TOTP requiere confirmación, da códigos de recuperación de un solo uso y permite step-up reciente", { skip: !prisma }, async (t) => {
  const db = prisma!;
  const suffix = Date.now();
  const user = await db.user.create({ data: { email: `mfa-${suffix}@example.test` } });
  const sessionId = `mfa-session-${suffix}`;
  await db.userAuthSession.create({ data: { sessionId, userId: user.id, expiresAt: new Date(Date.now() + 60_000) } });
  const oldKeyring = process.env.RATIO_SECRET_KEYRING;
  const oldVersion = process.env.RATIO_SECRET_ACTIVE_VERSION;
  process.env.RATIO_SECRET_ACTIVE_VERSION = "mfa-test";
  process.env.RATIO_SECRET_KEYRING = JSON.stringify({ "mfa-test": Buffer.alloc(32, 31).toString("base64") });
  t.after(async () => {
    await db.auditEvent.deleteMany({ where: { actorId: user.id } });
    await db.user.deleteMany({ where: { id: user.id } });
    if (oldKeyring === undefined) delete process.env.RATIO_SECRET_KEYRING; else process.env.RATIO_SECRET_KEYRING = oldKeyring;
    if (oldVersion === undefined) delete process.env.RATIO_SECRET_ACTIVE_VERSION; else process.env.RATIO_SECRET_ACTIVE_VERSION = oldVersion;
    await db.$disconnect();
  });

  const enrollment = await beginTotpEnrollment(db, user.id);
  const codes = await confirmTotpEnrollment(db, user.id, sessionId, totpAt(enrollment.secret));
  assert.equal(codes.length, 10);
  assert.equal((await db.userMfaFactor.findUniqueOrThrow({ where: { userId: user.id } })).status, "ENABLED");
  await requireRecentAuthentication(db, { userId: user.id, sessionId });
  await db.userAuthSession.update({ where: { sessionId }, data: { recentAuthAt: new Date(Date.now() - 6 * 60_000) } });
  await assert.rejects(() => requireRecentAuthentication(db, { userId: user.id, sessionId }), (error) => error instanceof MfaError && error.code === "RECENT_AUTH_REQUIRED");
  await verifyMfaChallenge(db, { userId: user.id, sessionId, code: codes[0]! });
  await requireRecentAuthentication(db, { userId: user.id, sessionId });
  await assert.rejects(() => verifyMfaChallenge(db, { userId: user.id, sessionId, code: codes[0]! }), (error) => error instanceof MfaError && error.code === "INVALID_CODE");
  await disableTotp(db, { userId: user.id, code: totpAt(enrollment.secret) });
  assert.equal(await db.userMfaFactor.count({ where: { userId: user.id } }), 0);
  assert.equal(await db.secretEnvelope.count({ where: { ownerId: user.id, purpose: "user:mfa:totp" } }), 0);
});
