import type { AiProviderKind } from "../../generated/prisma/enums.ts";

export type AiFailureKind = "TECHNICAL" | "AUTH_EXPIRED" | "QUOTA" | "SAFETY" | "POLICY" | "VALIDATION" | "USER_INPUT";
export class AiProviderError extends Error {
  readonly kind: AiFailureKind;
  constructor(kind: AiFailureKind) { super(kind); this.name = "AiProviderError"; this.kind = kind; }
}

export type AiProviderAdapter = {
  kind: AiProviderKind;
  authMethod: "API_KEY" | "OAUTH_DELEGATED" | "LOCAL";
  verify(apiKey: string, fetcher?: typeof fetch): Promise<{ models: string[]; capabilities: string[] }>;
  complete(apiKey: string, model: string, prompt: string, fetcher?: typeof fetch, options?: { responseFormat?: "json"; responseSchema?: Record<string, unknown>; maxOutputTokens?: number }): Promise<string>;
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

async function jsonRequest(fetcher: typeof fetch, url: string, init: RequestInit, timeoutMs = 20_000) {
  let response: Response;
  try { response = await fetcher(url, { ...init, signal: AbortSignal.timeout(timeoutMs) }); }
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
  const responseText = output.map((part) => string(record(part).text)).filter(Boolean).join("\n");
  if (responseText) return responseText;
  const choice = record(list(body.choices)[0]);
  const message = record(choice.message);
  if (string(message.content)) return string(message.content);
  return list(message.content).map((part) => string(record(part).text)).filter(Boolean).join("\n");
}

function ollamaUrl(value: string) {
  const raw = value.trim().replace(/\/+$/, "");
  let parsed: URL;
  try { parsed = new URL(raw); } catch { throw new AiProviderError("VALIDATION"); }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new AiProviderError("VALIDATION");
  return parsed.toString().replace(/\/$/, "");
}

export function ollamaLocalConfig() {
  return {
    enabled: process.env.OLLAMA_ENABLED !== "false",
    baseUrl: ollamaUrl(process.env.OLLAMA_BASE_URL?.trim() || "http://127.0.0.1:11434"),
    model: process.env.OLLAMA_MODEL?.trim() || "qwen3:1.7b",
  };
}

function managedOnlineUrl(value: string) {
  const raw = value.trim().replace(/\/+$/, "");
  let parsed: URL;
  try { parsed = new URL(raw); } catch { throw new AiProviderError("VALIDATION"); }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") throw new AiProviderError("VALIDATION");
  return parsed.toString().replace(/\/$/, "");
}

export type RatioManagedOnlineConfig = {
  enabled: boolean;
  configured: boolean;
  apiKey: string;
  baseUrl: string;
  model: string;
  maxConcurrent: number;
};

export function ratioManagedOnlineConfig(env: NodeJS.ProcessEnv = process.env): RatioManagedOnlineConfig {
  const enabled = env.RATIO_ONLINE_AI_ENABLED !== "false";
  const rawConcurrent = Number(env.RATIO_ONLINE_AI_MAX_CONCURRENT ?? "1");
  return {
    enabled,
    configured: enabled,
    apiKey: "",
    baseUrl: managedOnlineUrl(env.RATIO_ONLINE_AI_BASE_URL?.trim() || "https://mlvoca.com/api"),
    model: env.RATIO_ONLINE_AI_MODEL?.trim() || "deepseek-r1:1.5b",
    maxConcurrent: Number.isFinite(rawConcurrent) ? Math.max(1, Math.min(Math.floor(rawConcurrent), 4)) : 1,
  };
}

export function createRatioManagedOnlineAdapter(): AiProviderAdapter | null {
  const config = ratioManagedOnlineConfig();
  if (!config.configured) return null;
  return {
    kind: "RATIO_MANAGED" as AiProviderKind,
    authMethod: "LOCAL",
    async verify(_value, _fetcher = fetch) {
      return { models: ["tinyllama", "deepseek-r1:1.5b"], capabilities: ["TEXT_GENERATION", "MANAGED_ONLINE", "NO_AUTHENTICATION"] };
    },
    async complete(value, model, prompt, fetcher = fetch, options) {
      if (!prompt.trim() || prompt.length > 200_000) throw new AiProviderError("USER_INPUT");
      const maxOutputTokens = Math.max(128, Math.min(options?.maxOutputTokens ?? 768, 1024));
      const body = await jsonRequest(fetcher, `${config.baseUrl}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          prompt,
          stream: false,
          ...(options?.responseSchema ? { format: options.responseSchema } : options?.responseFormat === "json" ? { format: "json" } : {}),
          options: { temperature: options?.responseFormat === "json" ? 0.2 : 0.5, num_predict: maxOutputTokens },
        }),
      }, 240_000);
      const text = string(body.response);
      if (!text) throw new AiProviderError("TECHNICAL");
      return text;
    },
  };
}

export function createOllamaLocalAdapter(): AiProviderAdapter | null {
  if (!ollamaLocalConfig().enabled) return null;
  return {
    kind: "OLLAMA_LOCAL" as AiProviderKind,
    authMethod: "LOCAL",
    async verify(value, fetcher = fetch) {
      const baseUrl = ollamaUrl(value);
      const body = await jsonRequest(fetcher, `${baseUrl}/api/tags`, { method: "GET" }, 10_000);
      const models = list(body.models).map((item) => string(record(item).name)).filter(Boolean);
      return { models, capabilities: ["TEXT_GENERATION", "LOCAL_INFERENCE"] };
    },
    async complete(value, model, prompt, fetcher = fetch, options) {
      if (!prompt.trim() || prompt.length > 200_000) throw new AiProviderError("USER_INPUT");
      const baseUrl = ollamaUrl(value);
      const maxOutputTokens = Math.max(128, Math.min(options?.maxOutputTokens ?? 768, 1024));
      const body = await jsonRequest(fetcher, `${baseUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: prompt }],
          stream: false,
          think: false,
          ...(options?.responseSchema ? { format: options.responseSchema } : options?.responseFormat === "json" ? { format: "json" } : {}),
          options: { temperature: options?.responseFormat === "json" ? 0.2 : 0.5, num_predict: maxOutputTokens },
        }),
      }, 180_000);
      const message = record(body.message);
      const text = string(message.content);
      if (!text) throw new AiProviderError("TECHNICAL");
      return text;
    },
  };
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
