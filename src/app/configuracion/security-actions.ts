"use server";

import { redirect } from "next/navigation";
import { auth, signOut } from "@/auth";
import { AccountSecurityError, changeOwnPassword } from "@/lib/settings/security";
import { prisma } from "@/lib/prisma";

export type SecurityActionState = { ok?: string; error?: string };

export async function changeLocalPassword(_state: SecurityActionState, formData: FormData): Promise<SecurityActionState> {
  const session = await auth();
  const userId = session?.user?.id ? Number(session.user.id) : null;
  if (!userId || !session?.user?.authSessionId) return { error: "notAuthorized" };
  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  try {
    await prisma.$transaction(async (tx) => {
      await changeOwnPassword(tx, userId, currentPassword, newPassword);
      await tx.userAuthSession.updateMany({ where: { userId, sessionId: { not: session.user.authSessionId }, revokedAt: null }, data: { revokedAt: new Date() } });
    });
  } catch (error) {
    if (error instanceof AccountSecurityError) {
      const messages: Record<string, string> = {
        NEW_PASSWORD_INVALID: "passwordLength",
        NEW_PASSWORD_MUST_DIFFER: "passwordMustDiffer",
        LOCAL_PASSWORD_UNAVAILABLE: "localPasswordUnavailable",
        CURRENT_PASSWORD_INCORRECT: "currentPasswordIncorrect",
      };
      return { error: messages[error.code] ?? "passwordUpdateFailed" };
    }
    return { error: "passwordUpdateFailed" };
  }
  return { ok: "passwordUpdated" };
}

export async function revokeAuthSession(formData: FormData) {
  const session = await auth();
  const userId = session?.user?.id ? Number(session.user.id) : null;
  const id = Number(formData.get("sessionId"));
  if (!userId || !session?.user?.authSessionId) redirect("/auth");
  if (!Number.isInteger(id) || id <= 0) redirect("/configuracion/cuenta-seguridad?sesiones=error");
  const authSession = await prisma.userAuthSession.findFirst({ where: { id, userId, revokedAt: null } });
  if (!authSession) redirect("/configuracion/cuenta-seguridad?sesiones=error");
  await prisma.$transaction([
    prisma.userAuthSession.update({ where: { id }, data: { revokedAt: new Date() } }),
    prisma.auditEvent.create({ data: { actorId: userId, action: "AUTH_SESSION_REVOKED", resourceType: "UserAuthSession", resourceId: String(id), result: "SUCCESS", changes: { current: authSession.sessionId === session.user.authSessionId } } }),
  ]);
  if (authSession.sessionId === session.user.authSessionId) await signOut({ redirectTo: "/auth" });
  redirect("/configuracion/cuenta-seguridad?sesiones=actualizada");
}

export async function revokeOtherAuthSessions() {
  const session = await auth();
  const userId = session?.user?.id ? Number(session.user.id) : null;
  if (!userId || !session?.user?.authSessionId) redirect("/auth");
  if (!session.user.authSessionId) redirect("/configuracion/cuenta-seguridad?sesiones=error");
  await prisma.$transaction(async (tx) => {
    const result = await tx.userAuthSession.updateMany({ where: { userId, sessionId: { not: session.user.authSessionId }, revokedAt: null }, data: { revokedAt: new Date() } });
    await tx.auditEvent.create({ data: { actorId: userId, action: "OTHER_AUTH_SESSIONS_REVOKED", resourceType: "UserAuthSession", resourceId: String(userId), result: "SUCCESS", changes: { count: result.count } } });
  });
  redirect("/configuracion/cuenta-seguridad?sesiones=cerradas");
}
