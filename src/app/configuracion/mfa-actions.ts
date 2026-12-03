"use server";

import { auth } from "@/auth";
import type { Session } from "next-auth";
import { requireUser } from "@/lib/catalog/access";
import { prisma } from "@/lib/prisma";
import { beginTotpEnrollment, confirmTotpEnrollment, disableTotp, MfaError, verifyMfaChallenge, verifyPasswordStepUp } from "@/lib/settings/mfa";

export type MfaActionState = { error?: string; ok?: string; secret?: string; provisioningUri?: string; recoveryCodes?: string[] };

function sessionId(session: Session | null) { return session?.user?.authSessionId ?? ""; }

export async function startTotpAction(_state: MfaActionState, _formData: FormData): Promise<MfaActionState> {
  void _state;
  void _formData;
  const userId = await requireUser();
  try {
    const enrollment = await beginTotpEnrollment(prisma, userId);
    return { secret: enrollment.secret, provisioningUri: enrollment.provisioningUri };
  } catch (error) {
    if (error instanceof MfaError) return { error: error.code === "NOT_CONFIGURED" ? "mfaAlreadyEnabled" : "mfaSetupFailed" };
    return { error: "mfaSetupFailed" };
  }
}

export async function confirmTotpAction(_state: MfaActionState, formData: FormData): Promise<MfaActionState> {
  const session = await auth();
  const userId = session?.user?.id ? Number(session.user.id) : null;
  const code = String(formData.get("code") ?? "").trim();
  if (!userId || !sessionId(session)) return { error: "notAuthorized" };
  try {
    const recoveryCodes = await confirmTotpEnrollment(prisma, userId, sessionId(session), code);
    return { ok: "mfaEnabled", recoveryCodes };
  } catch (error) {
    if (error instanceof MfaError) return { error: error.code === "INVALID_CODE" ? "invalidMfaCode" : "mfaSetupFailed" };
    return { error: "mfaSetupFailed" };
  }
}

export async function verifyRecentStepUpAction(_state: MfaActionState, formData: FormData): Promise<MfaActionState> {
  const session = await auth();
  const userId = session?.user?.id ? Number(session.user.id) : null;
  const proof = String(formData.get("proof") ?? "");
  if (!userId || !sessionId(session)) return { error: "notAuthorized" };
  try {
    const factor = await prisma.userMfaFactor.findFirst({ where: { userId, status: "ENABLED" }, select: { id: true } });
    if (factor) await verifyMfaChallenge(prisma, { userId, sessionId: sessionId(session), code: proof });
    else await verifyPasswordStepUp(prisma, { userId, sessionId: sessionId(session), password: proof });
    return { ok: "recentAuthVerified" };
  } catch (error) {
    if (error instanceof MfaError) return { error: error.code === "PASSWORD_REQUIRED" ? "mfaMustVerify" : error.code === "INVALID_CODE" ? "invalidMfaCode" : "recentAuthFailed" };
    return { error: "recentAuthFailed" };
  }
}

export async function disableTotpAction(_state: MfaActionState, formData: FormData): Promise<MfaActionState> {
  const session = await auth();
  const userId = session?.user?.id ? Number(session.user.id) : null;
  const code = String(formData.get("code") ?? "").trim();
  if (!userId || !sessionId(session)) return { error: "notAuthorized" };
  try {
    await disableTotp(prisma, { userId, code });
    await prisma.userAuthSession.updateMany({ where: { userId, sessionId: sessionId(session), revokedAt: null }, data: { recentAuthAt: new Date() } });
    return { ok: "mfaDisabled" };
  } catch (error) {
    if (error instanceof MfaError) return { error: error.code === "INVALID_CODE" ? "invalidMfaCode" : "mfaDisableFailed" };
    return { error: "mfaDisableFailed" };
  }
}
