import type { AiProviderKind } from "../../generated/prisma/enums.ts";

export type AiFailureKind = "TECHNICAL" | "AUTH_EXPIRED" | "QUOTA" | "SAFETY" | "POLICY" | "VALIDATION" | "USER_INPUT";
export class AiProviderError extends Error {
  readonly kind: AiFailureKind;
  constructor(kind: AiFailureKind) { super(kind); this.name = "AiProviderError"; this.kind = kind; }
}

export type AiProviderAdapter = {
  kind: AiProviderKind;
  authMethod: "API_KEY" | "OAUTH_DELEGATED";
  verify(apiKey: string, fetcher?: typeof fetch): Promise<{ models: string[]; capabilities: string[] }>;
  complete(apiKey: string, model: string, prompt: string, fetcher?: typeof fetch): Promise<string>;
};

type Json = Record<string, unknown>;
function record(value: unknown): Json { return value && typeof value === "object" ? value as Json : {}; }
function list(value: unknown): unknown[] { return Array.isArray(value) ? value : []; }
function string(value: unknown): string { return typeof value === "string" ? value : ""; }

function failure(status: number, body: unknown): AiProviderError {
  const root = record(body);
  const error = record(root.error);
  const code = `${string(error.code)} ${string(error.type)} ${string(error.status)}`.toLowerCase();
  if (status === 401) return new AiProviderError("AUTH_EXPIRED");
  if (status === 429) return new AiProviderError("QUOTA");
  if (status === 403) return new AiProviderError("POLICY");
  if (/safety|content_filter|refusal|blocked/.test(code)) return new AiProviderError("SAFETY");
  if (/policy|permission|forbidden/.test(code)) return new AiProviderError("POLICY");
  if (status === 400 || status === 422) return new AiProviderError("VALIDATION");
  if (status >= 500 || status === 408) return new AiProviderError("TECHNICAL");
  return new AiProviderError("USER_INPUT");
}

async function jsonRequest(fetcher: typeof fetch, url: string, init: RequestInit) {
  let response: Response;
  try { response = await fetcher(url, { ...init, signal: AbortSignal.timeout(20_000) }); }
  catch { throw new AiProviderError("TECHNICAL"); }
  let body: unknown;
  try { body = await response.json(); } catch { body = {}; }
  if (!response.ok) throw failure(response.status, body);
  return record(body);
}

function apiKey(apiKey: string) {
  if (apiKey.trim().length < 8 || apiKey.length > 4096 || /[\r\n]/.test(apiKey)) throw new AiProviderError("USER_INPUT");
  return apiKey.trim();
}

function bearer(key: string): HeadersInit { return { Authorization: `Bearer ${key}` }; }
function openAiModels(body: Json) { return list(body.data).map((item) => string(record(item).id)).filter(Boolean); }
function geminiModels(body: Json) { return list(body.models).filter((item) => list(record(item).supportedGenerationMethods).includes("generateContent")).map((item) => string(record(item).name)).filter(Boolean); }
function anthropicText(body: Json) { return list(body.content).map((part) => string(record(part).text)).filter(Boolean).join("\n"); }
function openAiText(body: Json) {
  if (string(body.output_text)) return string(body.output_text);
  const output = list(body.output).flatMap((item) => list(record(item).content));
  return output.map((part) => string(record(part).text)).filter(Boolean).join("\n");
}

export function createApiKeyAdapter(kind: AiProviderKind): AiProviderAdapter | null {
  if (kind === "OPENAI") return {
    kind, authMethod: "API_KEY",
    async verify(value, fetcher = fetch) { const body = await jsonRequest(fetcher, "https://api.openai.com/v1/models", { headers: bearer(apiKey(value)) }); return { models: openAiModels(body), capabilities: ["TEXT_GENERATION"] }; },
    async complete(value, model, prompt, fetcher = fetch) {
      if (!prompt.trim() || prompt.length > 200_000) throw new AiProviderError("USER_INPUT");
      const body = await jsonRequest(fetcher, "https://api.openai.com/v1/responses", { method: "POST", headers: { ...bearer(apiKey(value)), "Content-Type": "application/json" }, body: JSON.stringify({ model, input: prompt }) });
      const text = openAiText(body); if (!text) throw new AiProviderError("TECHNICAL"); return text;
    },
  };
  if (kind === "GOOGLE_GEMINI") return {
    kind, authMethod: "API_KEY",
    async verify(value, fetcher = fetch) { const body = await jsonRequest(fetcher, "https://generativelanguage.googleapis.com/v1beta/models", { headers: { "x-goog-api-key": apiKey(value) } }); return { models: geminiModels(body), capabilities: ["TEXT_GENERATION"] }; },
    async complete(value, model, prompt, fetcher = fetch) {
      if (!prompt.trim() || prompt.length > 200_000) throw new AiProviderError("USER_INPUT");
      const path = model.startsWith("models/") ? model : `models/${model}`;
      const body = await jsonRequest(fetcher, `https://generativelanguage.googleapis.com/v1beta/${path}:generateContent`, { method: "POST", headers: { "x-goog-api-key": apiKey(value), "Content-Type": "application/json" }, body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }] }) });
      const candidate = record(list(body.candidates)[0]); const content = record(candidate.content); const text = list(content.parts).map((part) => string(record(part).text)).filter(Boolean).join("\n");
      if (candidate.finishReason === "SAFETY") throw new AiProviderError("SAFETY");
      if (!text) throw new AiProviderError("TECHNICAL"); return text;
    },
  };
  if (kind === "ANTHROPIC_CLAUDE") return {
    kind, authMethod: "API_KEY",
    async verify(value, fetcher = fetch) { const body = await jsonRequest(fetcher, "https://api.anthropic.com/v1/models", { headers: { "x-api-key": apiKey(value), "anthropic-version": "2023-06-01" } }); return { models: list(body.data).map((item) => string(record(item).id)).filter(Boolean), capabilities: ["TEXT_GENERATION"] }; },
    async complete(value, model, prompt, fetcher = fetch) {
      if (!prompt.trim() || prompt.length > 200_000) throw new AiProviderError("USER_INPUT");
      const body = await jsonRequest(fetcher, "https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-api-key": apiKey(value), "anthropic-version": "2023-06-01", "Content-Type": "application/json" }, body: JSON.stringify({ model, max_tokens: 2048, messages: [{ role: "user", content: prompt }] }) });
      const text = anthropicText(body); if (!text) throw new AiProviderError("TECHNICAL"); return text;
    },
  };
  if (kind === "DEEPSEEK") return {
    kind, authMethod: "API_KEY",
    async verify(value, fetcher = fetch) { const body = await jsonRequest(fetcher, "https://api.deepseek.com/models", { headers: bearer(apiKey(value)) }); return { models: openAiModels(body), capabilities: ["TEXT_GENERATION"] }; },
    async complete(value, model, prompt, fetcher = fetch) {
      if (!prompt.trim() || prompt.length > 200_000) throw new AiProviderError("USER_INPUT");
      const body = await jsonRequest(fetcher, "https://api.deepseek.com/chat/completions", { method: "POST", headers: { ...bearer(apiKey(value)), "Content-Type": "application/json" }, body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }] }) });
      const text = string(record(list(body.choices)[0] && record(list(body.choices)[0]).message).content); if (!text) throw new AiProviderError("TECHNICAL"); return text;
    },
  };
  return null;
}

export function canUseFallback(kind: AiFailureKind) {
  return kind === "TECHNICAL" || kind === "AUTH_EXPIRED" || kind === "QUOTA";
}
