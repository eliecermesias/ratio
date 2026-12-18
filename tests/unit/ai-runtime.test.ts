import assert from "node:assert/strict";
import test from "node:test";
import { executeRatioAiTask, RatioAiRuntimeError } from "../../src/lib/ai/runtime.ts";
import type { RatioAiContext, RatioAiToolDefinition } from "../../src/lib/ai/contracts.ts";

const context: RatioAiContext = {
  contractVersion: "ratio-ai-context.v1",
  userId: 7,
  institutionId: 421,
  module: "PLANEIA",
  purpose: "Preparar sesión",
  scope: { institutionId: 421, programId: 10, courseId: 20, sessionId: 50 },
};

const tool: RatioAiToolDefinition = {
  name: "read_session_context",
  description: "Lee el contexto de una sesión",
  readOnly: true,
  requiredScope: ["sessionId"],
  execute: async () => ({}),
};

test("el runtime valida herramienta y delega en el ejecutor configurado", async () => {
  let received: unknown;
  const result = await executeRatioAiTask({} as never, { context, tool, prompt: "Genera un borrador" }, async (_db, input) => {
    received = input;
    return { response: "propuesta", provider: "OPENAI", usedFallback: false };
  });
  assert.deepEqual(result, { response: "propuesta", provider: "OPENAI", usedFallback: false });
  assert.deepEqual(received, { userId: 7, prompt: "Genera un borrador", institutionId: 421, programId: 10, courseId: 20, fetcher: undefined });
});

test("el runtime conserva el resultado de fallback del ejecutor", async () => {
  const result = await executeRatioAiTask({} as never, { context, tool, prompt: "Reintenta" }, async () => ({ response: "respaldo", provider: "GOOGLE_GEMINI", usedFallback: true }));
  assert.equal(result.usedFallback, true);
  assert.equal(result.provider, "GOOGLE_GEMINI");
});

test("deniega contexto o herramienta sin el alcance requerido", async () => {
  await assert.rejects(() => executeRatioAiTask({} as never, { context: { ...context, institutionId: 0 }, tool, prompt: "x" }, async () => ({ response: "", provider: "OPENAI", usedFallback: false })), (error: unknown) => error instanceof RatioAiRuntimeError && error.code === "CONTEXT_INVALID");
  await assert.rejects(() => executeRatioAiTask({} as never, { context: { ...context, scope: { institutionId: 421 } }, tool, prompt: "x" }, async () => ({ response: "", provider: "OPENAI", usedFallback: false })), (error: unknown) => error instanceof RatioAiRuntimeError && error.code === "TOOL_NOT_ALLOWED");
});
