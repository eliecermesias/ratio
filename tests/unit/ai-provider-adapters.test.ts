import assert from "node:assert/strict";
import test from "node:test";
import { AiProviderKind } from "../../src/generated/prisma/enums.ts";
import { canUseFallback, createApiKeyAdapter, createOllamaLocalAdapter, createRatioManagedOnlineAdapter, AiProviderError } from "../../src/lib/ai/provider-adapters.ts";

const cases = [
  { kind: AiProviderKind.OPENAI, list: { data: [{ id: "gpt-test" }] }, response: { output_text: "respuesta OpenAI" }, model: "gpt-test" },
  { kind: AiProviderKind.GOOGLE_GEMINI, list: { models: [{ name: "models/gemini-test", supportedGenerationMethods: ["generateContent"] }] }, response: { candidates: [{ content: { parts: [{ text: "respuesta Gemini" }] } }] }, model: "models/gemini-test" },
  { kind: AiProviderKind.ANTHROPIC_CLAUDE, list: { data: [{ id: "claude-test" }] }, response: { content: [{ type: "text", text: "respuesta Claude" }] }, model: "claude-test" },
  { kind: AiProviderKind.DEEPSEEK, list: { data: [{ id: "deepseek-test" }] }, response: { choices: [{ message: { content: "respuesta DeepSeek" } }] }, model: "deepseek-test" },
];

for (const item of cases) test(`adapta verificación y generación para ${item.kind}`, async () => {
  const adapter = createApiKeyAdapter(item.kind)!;
  let requestCount = 0;
  const fetcher: typeof fetch = async (_input, init) => {
    requestCount += 1;
    assert.equal(new URL(String(_input)).searchParams.has("key"), false);
    assert.ok(init?.headers);
    return new Response(JSON.stringify(requestCount === 1 ? item.list : item.response), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  const verified = await adapter.verify("api-key-secret", fetcher);
  assert.deepEqual(verified.models, [item.model]);
  assert.equal(await adapter.complete("api-key-secret", item.model, "contenido privado", fetcher), item.response.output_text ?? (item.kind === AiProviderKind.GOOGLE_GEMINI ? "respuesta Gemini" : item.kind === AiProviderKind.ANTHROPIC_CLAUDE ? "respuesta Claude" : "respuesta DeepSeek"));
  assert.equal(requestCount, 2);
});

test("clasifica fallos de forma que solo se puedan respaldar fallos técnicos recuperables", async () => {
  const adapter = createApiKeyAdapter(AiProviderKind.OPENAI)!;
  for (const [status, kind] of [[401, "AUTH_EXPIRED"], [429, "QUOTA"], [403, "POLICY"], [400, "VALIDATION"], [503, "TECHNICAL"]] as const) {
    const errorBody = status === 403 ? { error: { code: "policy_rejected" } } : { error: {} };
    await assert.rejects(() => adapter.verify("api-key-secret", async () => new Response(JSON.stringify(errorBody), { status })), (error: unknown) => error instanceof AiProviderError && error.kind === kind);
    assert.equal(canUseFallback(kind), status === 401 || status === 429 || status === 503);
  }
  assert.equal(canUseFallback("SAFETY"), false);
  assert.equal(canUseFallback("USER_INPUT"), false);
});

test("adapta Ollama local sin exigir una clave API", async () => {
  const previous = process.env.OLLAMA_ENABLED;
  process.env.OLLAMA_ENABLED = "true";
  try {
    const adapter = createOllamaLocalAdapter()!;
    let requestCount = 0;
    const fetcher: typeof fetch = async (input, init) => {
      requestCount += 1;
      const url = String(input);
      if (requestCount === 1) {
        assert.equal(url, "http://127.0.0.1:11434/api/tags");
        return new Response(JSON.stringify({ models: [{ name: "qwen3:4b" }] }), { status: 200 });
      }
      assert.equal(url, "http://127.0.0.1:11434/api/chat");
      const body = JSON.parse(String(init?.body)) as { model: string; stream: boolean; messages: Array<{ content: string }> };
      assert.deepEqual(body, { model: "qwen3:4b", stream: false, think: false, messages: [{ role: "user", content: "prepara la sesión" }], options: { temperature: 0.5, num_predict: 768 } });
      return new Response(JSON.stringify({ message: { content: "respuesta local" } }), { status: 200 });
    };
    assert.deepEqual(await adapter.verify("http://127.0.0.1:11434", fetcher), { models: ["qwen3:4b"], capabilities: ["TEXT_GENERATION", "LOCAL_INFERENCE"] });
    assert.equal(await adapter.complete("http://127.0.0.1:11434", "qwen3:4b", "prepara la sesión", fetcher), "respuesta local");
  } finally {
    if (previous === undefined) delete process.env.OLLAMA_ENABLED; else process.env.OLLAMA_ENABLED = previous;
  }
});

test("adapta el servicio online experimental sin autenticación", async () => {
  const previous = {
    enabled: process.env.RATIO_ONLINE_AI_ENABLED,
    baseUrl: process.env.RATIO_ONLINE_AI_BASE_URL,
    model: process.env.RATIO_ONLINE_AI_MODEL,
  };
  process.env.RATIO_ONLINE_AI_ENABLED = "true";
  process.env.RATIO_ONLINE_AI_BASE_URL = "https://mlvoca.test/api";
  process.env.RATIO_ONLINE_AI_MODEL = "tinyllama";
  try {
    const adapter = createRatioManagedOnlineAdapter()!;
    const response = await adapter.complete("", "tinyllama", "prepara la sesión", async (input, init) => {
      assert.equal(String(input), "https://mlvoca.test/api/generate");
      const request = JSON.parse(String(init?.body)) as { model: string; stream: boolean; format?: string };
      assert.equal(request.model, "tinyllama");
      assert.equal(request.stream, false);
      assert.equal(request.format, "json");
      assert.equal((init?.headers as Record<string, string>)["Authorization"], undefined);
      return new Response(JSON.stringify({ response: "respuesta online" }), { status: 200 });
    }, { responseFormat: "json", maxOutputTokens: 256 });
    assert.equal(response, "respuesta online");
  } finally {
    if (previous.enabled === undefined) delete process.env.RATIO_ONLINE_AI_ENABLED; else process.env.RATIO_ONLINE_AI_ENABLED = previous.enabled;
    if (previous.baseUrl === undefined) delete process.env.RATIO_ONLINE_AI_BASE_URL; else process.env.RATIO_ONLINE_AI_BASE_URL = previous.baseUrl;
    if (previous.model === undefined) delete process.env.RATIO_ONLINE_AI_MODEL; else process.env.RATIO_ONLINE_AI_MODEL = previous.model;
  }
});
