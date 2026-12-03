"use server";

import { auth, signOut } from "@/auth";
import { requireUser } from "@/lib/catalog/access";
import { prisma } from "@/lib/prisma";
import { MfaError, requireRecentAuthentication } from "@/lib/settings/mfa";
import { deactivateOwnAccount, PrivacyActionError, requestOwnPersonalDataExport } from "@/lib/settings/privacy";

export type PrivacyActionState = { error?: string; downloadUrl?: string; expiresAt?: string; ok?: string };

export async function requestPersonalDataExportAction(_state: PrivacyActionState, _formData: FormData): Promise<PrivacyActionState> {
  void _state;
  void _formData;
  const userId = await requireUser();
  const session = await auth();
  try {
    await requireRecentAuthentication(prisma, { userId, sessionId: session?.user?.authSessionId ?? "" });
    const request = await requestOwnPersonalDataExport(prisma, userId);
    return { downloadUrl: `/api/account/data-export/${request.token}`, expiresAt: request.expiresAt.toISOString() };
  } catch (error) {
    if (error instanceof MfaError && error.code === "RECENT_AUTH_REQUIRED") return { error: "recentAuthRequired" };
    return { error: "exportRequestFailed" };
  }
}

export async function deactivateOwnAccountAction(_state: PrivacyActionState, formData: FormData): Promise<PrivacyActionState> {
  const userId = await requireUser();
  const session = await auth();
  try {
    await requireRecentAuthentication(prisma, { userId, sessionId: session?.user?.authSessionId ?? "" });
    await deactivateOwnAccount(prisma, userId, formData.get("confirmDeactivation") === "on");
  } catch (error) {
    if (error instanceof MfaError && error.code === "RECENT_AUTH_REQUIRED") return { error: "recentAuthRequired" };
    if (error instanceof PrivacyActionError) return { error: error.code === "CONFIRMATION_REQUIRED" ? "deactivationConfirmationRequired" : "accountAlreadyDeactivated" };
    return { error: "deactivationFailed" };
  }
  await signOut({ redirectTo: "/auth?account=deactivated" });
  return { ok: "accountDeactivated" };
}
