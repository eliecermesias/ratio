import assert from "node:assert/strict";
import test from "node:test";
import { AiProviderKind } from "../../src/generated/prisma/enums.ts";
import { canUseFallback, createApiKeyAdapter, AiProviderError } from "../../src/lib/ai/provider-adapters.ts";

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
