import { createHmac, timingSafeEqual } from "node:crypto";
import { AiProviderError } from "./provider-adapters.ts";

export const COPILOT_PREVIEW_SCOPES = [
  "https://graph.microsoft.com/Sites.Read.All",
  "https://graph.microsoft.com/Mail.Read",
  "https://graph.microsoft.com/People.Read.All",
  "https://graph.microsoft.com/OnlineMeetingTranscript.Read.All",
  "https://graph.microsoft.com/Chat.Read",
  "https://graph.microsoft.com/ChannelMessage.Read.All",
  "https://graph.microsoft.com/ExternalItem.Read.All",
  "offline_access",
  "openid",
  "profile",
] as const;

export const COPILOT_PREVIEW_MODEL = "microsoft-365-copilot-chat-preview";
const GRAPH_ROOT = "https://graph.microsoft.com/beta/copilot";
const TOKEN_ROOT = "https://login.microsoftonline.com/organizations/oauth2/v2.0/token";
const AUTH_ROOT = "https://login.microsoftonline.com/organizations/oauth2/v2.0/authorize";

type Json = Record<string, unknown>;
const record = (value: unknown): Json => value && typeof value === "object" ? value as Json : {};
const text = (value: unknown) => typeof value === "string" ? value : "";

export type CopilotTokenBundle = {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
};

export class CopilotPreviewError extends AiProviderError {
  readonly code: "PREVIEW_DISABLED" | "CONSENT_BLOCKED" | "LICENSE_MISSING" | "INVALID_AUTH" | "PROVIDER_FAILED";
  constructor(code: CopilotPreviewError["code"]) {
    const failureKind = code === "INVALID_AUTH" ? "AUTH_EXPIRED" : code === "PROVIDER_FAILED" ? "TECHNICAL" : code === "LICENSE_MISSING" || code === "CONSENT_BLOCKED" || code === "PREVIEW_DISABLED" ? "POLICY" : "TECHNICAL";
    super(failureKind);
    this.code = code;
  }
}

export function copilotPreviewIsEnabled(env: NodeJS.ProcessEnv = process.env) {
  return env.NODE_ENV !== "production"
    && env.RATIO_COPILOT_CHAT_API_PREVIEW_ENABLED === "true"
    && Boolean(env.MICROSOFT_COPILOT_CLIENT_ID)
    && Boolean(env.MICROSOFT_COPILOT_CLIENT_SECRET)
    && Boolean(env.MICROSOFT_COPILOT_REDIRECT_URI);
}

export function copilotAuthorizeUrl(input: { clientId: string; redirectUri: string; state: string; codeChallenge: string }) {
  const url = new URL(AUTH_ROOT);
  url.searchParams.set("client_id", input.clientId);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("redirect_uri", input.redirectUri);
  url.searchParams.set("response_mode", "query");
  url.searchParams.set("scope", COPILOT_PREVIEW_SCOPES.join(" "));
  url.searchParams.set("state", input.state);
  url.searchParams.set("code_challenge", input.codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("prompt", "select_account");
  return url.toString();
}

export function signCopilotState(input: { state: string; userId: number; sessionId: string }, secret: string) {
  const payload = Buffer.from(JSON.stringify(input)).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyCopilotState(cookie: string, input: { state: string; userId: number; sessionId: string }, secret: string) {
  try {
    const [payload, signature] = cookie.split(".");
    if (!payload || !signature) return false;
    const expected = createHmac("sha256", secret).update(payload).digest();
    const supplied = Buffer.from(signature, "base64url");
    if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return false;
    const saved = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as typeof input;
    return saved.state === input.state && saved.userId === input.userId && saved.sessionId === input.sessionId;
  } catch { return false; }
}

function oauthBody(body: Json, now = Date.now(), fallbackRefreshToken = ""): CopilotTokenBundle {
  const accessToken = text(body.access_token);
  const refreshToken = text(body.refresh_token) || fallbackRefreshToken;
  const expiresIn = Number(body.expires_in);
  if (!accessToken || !refreshToken || !Number.isFinite(expiresIn) || expiresIn <= 0) throw new CopilotPreviewError("INVALID_AUTH");
  return { accessToken, refreshToken, expiresAt: now + expiresIn * 1000 };
}

async function parseResponse(response: Response) {
  try { return record(await response.json()); } catch { return {}; }
}

export async function exchangeCopilotCode(input: {
  code: string; codeVerifier: string; fetcher?: typeof fetch; env?: NodeJS.ProcessEnv; now?: number;
}) {
  const env = input.env ?? process.env;
  if (!copilotPreviewIsEnabled(env)) throw new CopilotPreviewError("PREVIEW_DISABLED");
  const body = new URLSearchParams({
    client_id: env.MICROSOFT_COPILOT_CLIENT_ID!,
    client_secret: env.MICROSOFT_COPILOT_CLIENT_SECRET!,
    grant_type: "authorization_code",
    code: input.code,
    redirect_uri: env.MICROSOFT_COPILOT_REDIRECT_URI!,
    code_verifier: input.codeVerifier,
    scope: COPILOT_PREVIEW_SCOPES.join(" "),
  });
  let response: Response;
  try { response = await (input.fetcher ?? fetch)(TOKEN_ROOT, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body, signal: AbortSignal.timeout(20_000) }); }
  catch { throw new CopilotPreviewError("PROVIDER_FAILED"); }
  const payload = await parseResponse(response);
  if (!response.ok) {
    const code = `${text(payload.error)} ${text(payload.error_description)}`.toLowerCase();
    if (/consent|scope|permission|unauthorized_client|admin/.test(code)) throw new CopilotPreviewError("CONSENT_BLOCKED");
    throw new CopilotPreviewError("INVALID_AUTH");
  }
  return { tokens: oauthBody(payload, input.now), scope: text(payload.scope) };
}

export async function refreshCopilotToken(refreshToken: string, input: { fetcher?: typeof fetch; env?: NodeJS.ProcessEnv; now?: number } = {}) {
  const env = input.env ?? process.env;
  if (!copilotPreviewIsEnabled(env)) throw new CopilotPreviewError("PREVIEW_DISABLED");
  const body = new URLSearchParams({
    client_id: env.MICROSOFT_COPILOT_CLIENT_ID!,
    client_secret: env.MICROSOFT_COPILOT_CLIENT_SECRET!,
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    redirect_uri: env.MICROSOFT_COPILOT_REDIRECT_URI!,
    scope: COPILOT_PREVIEW_SCOPES.join(" "),
  });
  let response: Response;
  try { response = await (input.fetcher ?? fetch)(TOKEN_ROOT, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body, signal: AbortSignal.timeout(20_000) }); }
  catch { throw new CopilotPreviewError("PROVIDER_FAILED"); }
  const payload = await parseResponse(response);
  if (!response.ok) {
    const code = `${text(payload.error)} ${text(payload.error_description)}`.toLowerCase();
    if (/consent|scope|permission|unauthorized_client|admin/.test(code)) throw new CopilotPreviewError("CONSENT_BLOCKED");
    throw new CopilotPreviewError("INVALID_AUTH");
  }
  const tokens = oauthBody(payload, input.now, refreshToken);
  return { ...tokens, refreshToken: text(payload.refresh_token) || refreshToken };
}

function graphError(status: number, body: Json) {
  const error = record(body.error);
  const details = `${text(error.code)} ${text(error.message)}`.toLowerCase();
  if (status === 401) throw new AiProviderError("AUTH_EXPIRED");
  if (/licen[cs]e|entitlement|not.?licensed/.test(details)) throw new CopilotPreviewError("LICENSE_MISSING");
  if (status === 403 || /consent|scope|permission|forbidden/.test(details)) throw new CopilotPreviewError("CONSENT_BLOCKED");
  if (status === 429) throw new AiProviderError("QUOTA");
  if (status >= 500 || status === 408) throw new AiProviderError("TECHNICAL");
  throw new AiProviderError("USER_INPUT");
}

async function graphRequest(accessToken: string, url: string, init: RequestInit, fetcher: typeof fetch) {
  let response: Response;
  try { response = await fetcher(url, { ...init, headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json", ...init.headers }, signal: AbortSignal.timeout(30_000) }); }
  catch { throw new AiProviderError("TECHNICAL"); }
  const payload = await parseResponse(response);
  if (!response.ok) graphError(response.status, payload);
  return payload;
}

async function createConversation(accessToken: string, fetcher: typeof fetch) {
  const body = await graphRequest(accessToken, `${GRAPH_ROOT}/conversations`, { method: "POST", body: "{}" }, fetcher);
  const id = text(body.id);
  if (!id || !/^[a-zA-Z0-9-]+$/.test(id)) throw new AiProviderError("TECHNICAL");
  return id;
}

export function createCopilotChatPreviewAdapter() {
  return {
    kind: "MICROSOFT_COPILOT" as const,
    authMethod: "OAUTH_DELEGATED" as const,
    async verify(accessToken: string, fetcher: typeof fetch = fetch) {
      await createConversation(accessToken, fetcher);
      return { models: [COPILOT_PREVIEW_MODEL], capabilities: ["TEXT_GENERATION", "DELEGATED_OAUTH", "PREVIEW"] };
    },
    async complete(accessToken: string, _model: string, prompt: string, fetcher: typeof fetch = fetch) {
      if (!prompt.trim() || prompt.length > 200_000) throw new AiProviderError("USER_INPUT");
      const conversationId = await createConversation(accessToken, fetcher);
      const result = await graphRequest(accessToken, `${GRAPH_ROOT}/conversations/${conversationId}/chat`, {
        method: "POST",
        body: JSON.stringify({ message: { text: prompt }, locationHint: { timeZone: "UTC" }, contextualResources: { webContext: { isWebEnabled: false } } }),
      }, fetcher);
      const messages = Array.isArray(result.messages) ? result.messages : [];
      const responseMessage = [...messages].reverse().find((message) => {
        const item = record(message);
        return text(item["@odata.type"]).includes("copilotConversationResponseMessage") && text(item.text).trim();
      });
      const answer = text(record(responseMessage).text).trim();
      if (!answer) throw new AiProviderError("TECHNICAL");
      return answer;
    },
  };
}

export function parseCopilotTokenBundle(value: string): CopilotTokenBundle {
  try {
    const parsed = record(JSON.parse(value));
    const accessToken = text(parsed.accessToken);
    const refreshToken = text(parsed.refreshToken);
    const expiresAt = Number(parsed.expiresAt);
    if (!accessToken || !refreshToken || !Number.isFinite(expiresAt)) throw new Error();
    return { accessToken, refreshToken, expiresAt };
  } catch { throw new CopilotPreviewError("INVALID_AUTH"); }
}
