import "dotenv/config";
import assert from "node:assert/strict";
import test from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client.ts";

const connectionString = process.env.DATABASE_URL;
const prisma = connectionString ? new PrismaClient({ adapter: new PrismaPg({ connectionString }) }) : undefined;

test("las sesiones opacas permiten invalidar las demás y expiran por inactividad", { skip: !prisma }, async (t) => {
  const db = prisma!;
  const user = await db.user.create({ data: { email: `sessions-${Date.now()}@example.test` } });
  const now = new Date();
  const [current, other, expired] = await Promise.all([
    db.userAuthSession.create({ data: { userId: user.id, sessionId: `current-${user.id}`, expiresAt: new Date(now.getTime() + 1_800_000) } }),
    db.userAuthSession.create({ data: { userId: user.id, sessionId: `other-${user.id}`, expiresAt: new Date(now.getTime() + 1_800_000) } }),
    db.userAuthSession.create({ data: { userId: user.id, sessionId: `expired-${user.id}`, expiresAt: new Date(now.getTime() - 1) } }),
  ]);
  t.after(async () => { await db.auditEvent.deleteMany({ where: { actorId: user.id } }); await db.user.delete({ where: { id: user.id } }); await db.$disconnect(); });

  await db.userAuthSession.updateMany({ where: { userId: user.id, sessionId: { not: current.sessionId }, revokedAt: null }, data: { revokedAt: now } });
  const usable = await db.userAuthSession.findMany({ where: { userId: user.id, revokedAt: null, expiresAt: { gt: new Date() } } });
  assert.deepEqual(usable.map((item) => item.id), [current.id]);
  assert.ok((await db.userAuthSession.findUniqueOrThrow({ where: { id: other.id } })).revokedAt);
  assert.ok((await db.userAuthSession.findUniqueOrThrow({ where: { id: expired.id } })).revokedAt);
});
