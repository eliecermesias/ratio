import { hashPassword, verifyPassword } from "../password-core.ts";

type SecurityDatabase = {
  user: {
    findUnique(args: unknown): Promise<{
      id: number;
      passwordHash: string | null;
      accounts?: Array<{ provider: string }>;
    } | null>;
    updateMany(args: unknown): Promise<{ count: number }>;
  };
  auditEvent: { create(args: unknown): Promise<unknown> };
};

export class AccountSecurityError extends Error {
  readonly code: string;
  constructor(code: string) {
    super(code);
    this.name = "AccountSecurityError";
    this.code = code;
  }
}

export async function getOwnAccessMethods(db: SecurityDatabase, userId: number) {
  if (!userId) throw new AccountSecurityError("AUTH_REQUIRED");
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { id: true, passwordHash: true, accounts: { select: { provider: true } } },
  });
  if (!user) throw new AccountSecurityError("USER_NOT_FOUND");
  return {
    hasLocalPassword: Boolean(user.passwordHash),
    providers: [...new Set((user.accounts ?? []).map(({ provider }) => provider))].sort(),
  };
}

export async function changeOwnPassword(
  db: SecurityDatabase,
  userId: number,
  currentPassword: string,
  newPassword: string,
) {
  if (!userId) throw new AccountSecurityError("AUTH_REQUIRED");
  if (newPassword.length < 12 || newPassword.length > 128) {
    throw new AccountSecurityError("NEW_PASSWORD_INVALID");
  }
  if (newPassword === currentPassword) {
    throw new AccountSecurityError("NEW_PASSWORD_MUST_DIFFER");
  }
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { id: true, passwordHash: true },
  });
  if (!user) throw new AccountSecurityError("USER_NOT_FOUND");
  if (!user.passwordHash) throw new AccountSecurityError("LOCAL_PASSWORD_UNAVAILABLE");
  if (!verifyPassword(currentPassword, user.passwordHash)) {
    throw new AccountSecurityError("CURRENT_PASSWORD_INCORRECT");
  }
  const result = await db.user.updateMany({
    where: { id: userId, passwordHash: user.passwordHash },
    data: { passwordHash: hashPassword(newPassword) },
  });
  if (result.count !== 1) throw new AccountSecurityError("PASSWORD_CHANGED_RETRY");
  await db.auditEvent.create({
    data: {
      actorId: userId,
      action: "LOCAL_PASSWORD_CHANGED",
      resourceType: "User",
      resourceId: String(userId),
      result: "SUCCESS",
      changes: { passwordChanged: true },
    },
  });
}
