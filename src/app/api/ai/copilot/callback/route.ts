import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { CopilotPreviewError, copilotPreviewIsEnabled, exchangeCopilotCode, verifyCopilotState } from "@/lib/ai/copilot-chat-preview";
import { connectPersonalCopilotPreview } from "@/lib/ai/copilot-preview-connection";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function resultUrl(request: Request, result: string) {
  return new URL(`/configuracion/servicios-ia?copilot=${encodeURIComponent(result)}`, request.url);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const session = await auth();
  const responseFor = (result: string) => {
    const response = NextResponse.redirect(resultUrl(request, result));
    const secure = url.protocol === "https:";
    const options = { httpOnly: true, secure, sameSite: "lax" as const, path: "/api/ai/copilot/callback", maxAge: 0 };
    response.cookies.set("ratio_copilot_state", "", options);
    response.cookies.set("ratio_copilot_verifier", "", options);
    return response;
  };
  if (!session?.user?.id || !session.user.authSessionId) return responseFor("not_authorized");
  if (!copilotPreviewIsEnabled()) return responseFor("preview_disabled");
  const stateCookie = request.headers.get("cookie")?.split(";").map((item) => item.trim()).find((item) => item.startsWith("ratio_copilot_state="))?.slice("ratio_copilot_state=".length);
  const verifierCookie = request.headers.get("cookie")?.split(";").map((item) => item.trim()).find((item) => item.startsWith("ratio_copilot_verifier="))?.slice("ratio_copilot_verifier=".length);
  const state = url.searchParams.get("state");
  if (!state || !stateCookie || !verifierCookie || !process.env.AUTH_SECRET || !verifyCopilotState(stateCookie, { state, userId: Number(session.user.id), sessionId: session.user.authSessionId }, process.env.AUTH_SECRET)) return responseFor("invalid_auth");
  let result = "connection_failed";
  try {
    const providerError = url.searchParams.get("error");
    if (providerError) {
      if (providerError === "access_denied" || providerError === "consent_required" || providerError === "admin_consent_required") result = "consent_blocked";
      else result = "invalid_auth";
    } else {
      const code = url.searchParams.get("code");
      if (!code) throw new CopilotPreviewError("INVALID_AUTH");
      const exchanged = await exchangeCopilotCode({ code, codeVerifier: decodeURIComponent(verifierCookie) });
      await connectPersonalCopilotPreview(prisma, { userId: Number(session.user.id), tokens: exchanged.tokens, scope: exchanged.scope });
      result = "connected";
    }
  } catch (error) {
    if (error instanceof CopilotPreviewError) {
      result = error.code === "CONSENT_BLOCKED" ? "consent_blocked" : error.code === "LICENSE_MISSING" ? "license_missing" : error.code === "INVALID_AUTH" ? "invalid_auth" : error.code === "PREVIEW_DISABLED" ? "preview_disabled" : "connection_failed";
    }
  }
  return responseFor(result);
}
