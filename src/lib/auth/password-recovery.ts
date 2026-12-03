import type { Prisma } from "../../generated/prisma/client.ts";

export async function consumePasswordRecoveryToken(tx: Prisma.TransactionClient, input: { tokenHash: string; passwordHash: string; now?: Date }) {
  const now = input.now ?? new Date();
  const record = await tx.passwordRecoveryToken.findUnique({ where: { tokenHash: input.tokenHash } });
  if (!record || record.consumedAt || record.expiresAt <= now) return false;
  const claimed = await tx.passwordRecoveryToken.updateMany({ where: { id: record.id, consumedAt: null, expiresAt: { gt: now } }, data: { consumedAt: now } });
  if (!claimed.count) return false;
  await tx.user.update({ where: { id: record.userId }, data: { passwordHash: input.passwordHash } });
  await tx.userAuthSession.updateMany({ where: { userId: record.userId, revokedAt: null }, data: { revokedAt: now } });
  await tx.auditEvent.create({ data: { actorId: record.userId, action: "PASSWORD_RECOVERED", resourceType: "PasswordRecoveryToken", resourceId: String(record.id), result: "SUCCESS", changes: { sessionsRevoked: true } } });
  return true;
}
