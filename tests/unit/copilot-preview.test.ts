import assert from "node:assert/strict";
import test from "node:test";
import {
  COPILOT_PREVIEW_MODEL,
  COPILOT_PREVIEW_SCOPES,
  CopilotPreviewError,
  copilotAuthorizeUrl,
  copilotPreviewIsEnabled,
  createCopilotChatPreviewAdapter,
  exchangeCopilotCode,
  refreshCopilotToken,
  signCopilotState,
  verifyCopilotState,
} from "../../src/lib/ai/copilot-chat-preview.ts";
import { canUseFallback } from "../../src/lib/ai/provider-adapters.ts";

const env = {
  NODE_ENV: "development",
  RATIO_COPILOT_CHAT_API_PREVIEW_ENABLED: "true",
  MICROSOFT_COPILOT_CLIENT_ID: "client-id",
  MICROSOFT_COPILOT_CLIENT_SECRET: "client-secret",
  MICROSOFT_COPILOT_REDIRECT_URI: "http://localhost:3000/api/ai/copilot/callback",
} as NodeJS.ProcessEnv;

test("el adaptador Copilot queda bloqueado por defecto y siempre en producción", () => {
  assert.equal(copilotPreviewIsEnabled({ NODE_ENV: "development" } as NodeJS.ProcessEnv), false);
  assert.equal(copilotPreviewIsEnabled({ ...env, NODE_ENV: "production" }), false);
  assert.equal(copilotPreviewIsEnabled(env), true);
});

test("OAuth state queda firmado y vinculado a la misma cuenta y sesión de RATIO", () => {
  const input = { state: "random-state", userId: 1, sessionId: "session-1" };
  const cookie = signCopilotState(input, "test-secret");
  assert.equal(verifyCopilotState(cookie, input, "test-secret"), true);
  assert.equal(verifyCopilotState(cookie, { ...input, userId: 2 }, "test-secret"), false);
  assert.equal(verifyCopilotState(cookie, { ...input, sessionId: "session-2" }, "test-secret"), false);
  assert.equal(verifyCopilotState(cookie, input, "wrong-secret"), false);
});

test("genera autorización work/school con PKCE y solo los scopes documentados", () => {
  const url = new URL(copilotAuthorizeUrl({ clientId: "client", redirectUri: "http://localhost/callback", state: "state", codeChallenge: "challenge" }));
  assert.equal(url.origin, "https://login.microsoftonline.com");
  assert.equal(url.pathname, "/organizations/oauth2/v2.0/authorize");
  assert.equal(url.searchParams.get("code_challenge_method"), "S256");
  assert.equal(url.searchParams.get("state"), "state");
  assert.deepEqual(url.searchParams.get("scope")?.split(" "), [...COPILOT_PREVIEW_SCOPES]);
  assert.ok(COPILOT_PREVIEW_SCOPES.includes("https://graph.microsoft.com/Mail.Read"));
});

test("canjea authorization code con verifier y devuelve tokens en memoria", async () => {
  const result = await exchangeCopilotCode({ code: "one-time-code", codeVerifier: "pkce-verifier", env, now: 1_000, fetcher: async (url, init) => {
    assert.equal(String(url), "https://login.microsoftonline.com/organizations/oauth2/v2.0/token");
    const form = new URLSearchParams(String(init?.body));
    assert.equal(form.get("grant_type"), "authorization_code");
    assert.equal(form.get("code_verifier"), "pkce-verifier");
    assert.equal(form.get("code"), "one-time-code");
    return Response.json({ access_token: "access-private", refresh_token: "refresh-private", expires_in: 3600, scope: "Mail.Read" });
  } });
  assert.deepEqual(result.tokens, { accessToken: "access-private", refreshToken: "refresh-private", expiresAt: 3_601_000 });
});

test("renueva tokens OAuth y conserva el refresh token si Microsoft no rota uno", async () => {
  const renewed = await refreshCopilotToken("refresh-old", { env, now: 5_000, fetcher: async (_url, init) => {
    const form = new URLSearchParams(String(init?.body));
    assert.equal(form.get("grant_type"), "refresh_token");
    assert.equal(form.get("refresh_token"), "refresh-old");
    return Response.json({ access_token: "access-new", expires_in: 1800 });
  } });
  assert.deepEqual(renewed, { accessToken: "access-new", refreshToken: "refresh-old", expiresAt: 1_805_000 });
});

test("verifica licencia y capacidad al crear una conversación sin enviar un prompt", async () => {
  const calls: string[] = [];
  const adapter = createCopilotChatPreviewAdapter();
  const verified = await adapter.verify("access-token", async (url, init) => {
    calls.push(`${init?.method} ${String(url)}`);
    assert.equal(init?.body, "{}");
    assert.equal(new Headers(init?.headers).get("Authorization"), "Bearer access-token");
    return Response.json({ id: "conversation-fixture", state: "active" }, { status: 201 });
  });
  assert.deepEqual(verified, { models: [COPILOT_PREVIEW_MODEL], capabilities: ["TEXT_GENERATION", "DELEGATED_OAUTH", "PREVIEW"] });
  assert.deepEqual(calls, ["POST https://graph.microsoft.com/beta/copilot/conversations"]);
});

test("clasifica consentimiento bloqueado y licencia ausente sin permitir fallback", async () => {
  const adapter = createCopilotChatPreviewAdapter();
  for (const [body, code] of [
    [{ error: { code: "Authorization_RequestDenied", message: "Admin consent is required for these permissions" } }, "CONSENT_BLOCKED"],
    [{ error: { code: "Forbidden", message: "User is not licensed for Microsoft 365 Copilot" } }, "LICENSE_MISSING"],
  ] as const) {
    await assert.rejects(() => adapter.verify("access-token", async () => Response.json(body, { status: 403 })), (error: unknown) => {
      assert.ok(error instanceof CopilotPreviewError);
      assert.equal(error.code, code);
      assert.equal(canUseFallback(error.kind), false);
      return true;
    });
  }
});

test("envía prompt con grounding web apagado y devuelve el texto de Copilot", async () => {
  const adapter = createCopilotChatPreviewAdapter();
  let call = 0;
  const result = await adapter.complete("access-token", COPILOT_PREVIEW_MODEL, "prompt privado", async (url, init) => {
    call += 1;
    if (call === 1) return Response.json({ id: "conversation-123" }, { status: 201 });
    assert.equal(String(url), "https://graph.microsoft.com/beta/copilot/conversations/conversation-123/chat");
    const body = JSON.parse(String(init?.body));
    assert.equal(body.message.text, "prompt privado");
    assert.equal(body.contextualResources.webContext.isWebEnabled, false);
    return Response.json({ messages: [
      { "@odata.type": "#microsoft.graph.copilotConversationResponseMessage", text: "prompt privado" },
      { "@odata.type": "#microsoft.graph.copilotConversationResponseMessage", text: "Respuesta de prueba" },
    ] });
  });
  assert.equal(result, "Respuesta de prueba");
  assert.equal(call, 2);
});
