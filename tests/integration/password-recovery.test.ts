import "dotenv/config";
import assert from "node:assert/strict";
import test from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client.ts";
import { consumePasswordRecoveryToken } from "../../src/lib/auth/password-recovery.ts";

const connectionString = process.env.DATABASE_URL;
const prisma = connectionString ? new PrismaClient({ adapter: new PrismaPg({ connectionString }) }) : undefined;

test("el token de recuperación es de un solo uso, expira y revoca sesiones", { skip: !prisma }, async (t) => {
  const db = prisma!;
  const user = await db.user.create({ data: { email: `recovery-${Date.now()}@example.test` } });
  const now = new Date();
  await db.passwordRecoveryToken.createMany({ data: [
    { userId: user.id, tokenHash: `usable-${user.id}`, expiresAt: new Date(now.getTime() + 60_000) },
    { userId: user.id, tokenHash: `expired-${user.id}`, expiresAt: new Date(now.getTime() - 1) },
  ] });
  const authSession = await db.userAuthSession.create({ data: { userId: user.id, sessionId: `recovery-session-${user.id}`, expiresAt: new Date(now.getTime() + 60_000) } });
  t.after(async () => { await db.auditEvent.deleteMany({ where: { actorId: user.id } }); await db.user.delete({ where: { id: user.id } }); await db.$disconnect(); });

  assert.equal(await db.$transaction((tx) => consumePasswordRecoveryToken(tx, { tokenHash: `usable-${user.id}`, passwordHash: "new-hash", now })), true);
  assert.equal(await db.$transaction((tx) => consumePasswordRecoveryToken(tx, { tokenHash: `usable-${user.id}`, passwordHash: "other-hash", now })), false);
  assert.equal(await db.$transaction((tx) => consumePasswordRecoveryToken(tx, { tokenHash: `expired-${user.id}`, passwordHash: "other-hash", now })), false);
  assert.equal((await db.user.findUniqueOrThrow({ where: { id: user.id } })).passwordHash, "new-hash");
  assert.ok((await db.userAuthSession.findUniqueOrThrow({ where: { id: authSession.id } })).revokedAt);
});
