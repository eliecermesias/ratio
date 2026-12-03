import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { MfaError, requireRecentAuthentication } from "@/lib/settings/mfa";
import { consumeOwnPersonalDataExport, PrivacyActionError } from "@/lib/settings/privacy";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(_request: Request, context: { params: Promise<{ token: string }> }) {
  const session = await auth();
  const userId = session?.user?.id ? Number(session.user.id) : null;
  if (!userId || !session?.user?.authSessionId) return Response.json({ error: "unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  try {
    await requireRecentAuthentication(prisma, { userId, sessionId: session.user.authSessionId });
  } catch (error) {
    if (error instanceof MfaError) return Response.json({ error: "recent_verification_required" }, { status: 403, headers: { "Cache-Control": "no-store" } });
    return Response.json({ error: "unavailable" }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }
  const { token } = await context.params;
  try {
    const payload = await consumeOwnPersonalDataExport(prisma, { userId, token });
    const body = JSON.stringify(payload, null, 2);
    return new Response(body, { status: 200, headers: {
      "Cache-Control": "no-store, private, max-age=0",
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ratio-personal-data-export.json"',
      "X-Content-Type-Options": "nosniff",
    } });
  } catch (error) {
    const status = error instanceof PrivacyActionError && error.code === "EXPORT_UNAVAILABLE" ? 410 : 500;
    return Response.json({ error: status === 410 ? "export_expired_or_used" : "export_failed" }, { status, headers: { "Cache-Control": "no-store" } });
  }
}
