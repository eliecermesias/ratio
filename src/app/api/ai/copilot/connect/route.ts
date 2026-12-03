import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { copilotAuthorizeUrl, copilotPreviewIsEnabled, signCopilotState } from "@/lib/ai/copilot-chat-preview";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.redirect(new URL("/auth", request.url));
  if (!copilotPreviewIsEnabled()) return NextResponse.redirect(new URL("/configuracion/servicios-ia?copilot=preview_disabled", request.url));

  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  const authSessionId = session.user.authSessionId;
  if (!authSessionId || !process.env.AUTH_SECRET) return NextResponse.redirect(new URL("/configuracion/servicios-ia?copilot=connection_failed", request.url));
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const redirectUri = process.env.MICROSOFT_COPILOT_REDIRECT_URI!;
  const response = NextResponse.redirect(copilotAuthorizeUrl({ clientId: process.env.MICROSOFT_COPILOT_CLIENT_ID!, redirectUri, state, codeChallenge: challenge }));
  const secure = new URL(request.url).protocol === "https:";
  const options = { httpOnly: true, secure, sameSite: "lax" as const, path: "/api/ai/copilot/callback", maxAge: 600 };
  response.cookies.set("ratio_copilot_state", signCopilotState({ state, userId: Number(session.user.id), sessionId: authSessionId }, process.env.AUTH_SECRET), options);
  response.cookies.set("ratio_copilot_verifier", verifier, options);
  return response;
}
