import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { assertRatioAiContext, canRunRatioAiTool, createDefaultRatioAiToolRegistry, createRatioAiToolRegistry, RatioAiContextError, toRatioAiSafeContext, type RatioAiContext, type RatioAiToolDefinition } from "../../src/lib/ai/contracts.ts";

const context: RatioAiContext = {
  contractVersion: "ratio-ai-context.v1",
  userId: 7,
  institutionId: 421,
  module: "PLANEIA",
  purpose: "Planificar una sesión",
  scope: { institutionId: 421, programId: 10, courseId: 20, academicPeriodId: 30, groupId: 40, sessionId: 50 },
};

test("exige IES activa y coherente con el alcance", () => {
  assert.deepEqual(assertRatioAiContext(context), context);
  assert.throws(() => assertRatioAiContext({ ...context, institutionId: 0 }), (error: unknown) => error instanceof RatioAiContextError && error.code === "MISSING_INSTITUTION");
  assert.throws(() => assertRatioAiContext({ ...context, scope: { ...context.scope, institutionId: 685 } }), (error: unknown) => error instanceof RatioAiContextError && error.code === "MISSING_INSTITUTION");
});

test("rechaza usuarios, propósito y alcance inválidos", () => {
  assert.throws(() => assertRatioAiContext({ ...context, userId: 0 }), (error: unknown) => error instanceof RatioAiContextError && error.code === "INVALID_USER");
  assert.throws(() => assertRatioAiContext({ ...context, purpose: "  " }), (error: unknown) => error instanceof RatioAiContextError && error.code === "MISSING_PURPOSE");
  assert.throws(() => assertRatioAiContext({ ...context, scope: { ...context.scope, groupId: -1 } }), (error: unknown) => error instanceof RatioAiContextError && error.code === "INVALID_SCOPE");
});

test("el registro solo permite herramientas declaradas y verifica su alcance", () => {
  const tool: RatioAiToolDefinition = { name: "read_session_context", description: "Lee la sesión", readOnly: true, requiredScope: ["sessionId"], execute: async () => ({}) };
  const registry = createRatioAiToolRegistry([tool]);
  assert.equal(registry.get("read_session_context"), tool);
  assert.equal(registry.get("search_materials"), undefined);
  assert.equal(canRunRatioAiTool(tool, context), true);
  assert.equal(canRunRatioAiTool(tool, { ...context, scope: { institutionId: 421 } }), false);
  assert.throws(() => createRatioAiToolRegistry([tool, tool]), /Herramienta duplicada/);
});

test("registra las capacidades transversales con el alcance mínimo requerido", () => {
  const registry = createDefaultRatioAiToolRegistry({ read_session_context: async () => ({ ok: true }) });
  assert.deepEqual(registry.list().map((item) => item.name), ["read_syllabia_agenda", "read_session_context", "search_materials", "check_resource_availability", "draft_resource_request", "draft_document"]);
  assert.equal(canRunRatioAiTool(registry.get("read_session_context")!, context), true);
  assert.equal(canRunRatioAiTool(registry.get("read_syllabia_agenda")!, context), true);
  assert.equal(canRunRatioAiTool(registry.get("read_session_context")!, { ...context, scope: { institutionId: 421 } }), false);
  assert.equal(registry.get("search_materials")?.readOnly, true);
  assert.equal(registry.get("draft_document")?.readOnly, false);
});

test("la documentación pública coincide con el contrato transversal", () => {
  const documentation = readFileSync(new URL("../../docs/planeaia-ai-contract.md", import.meta.url), "utf8");
  const registry = createDefaultRatioAiToolRegistry();
  assert.match(documentation, /ratio-ai-context\.v1/);
  assert.match(documentation, /ratio-ai-proposal\.v1/);
  for (const tool of registry.list()) assert.match(documentation, new RegExp("`" + tool.name + "`"));
  for (const scopeKey of ["institutionId", "programId", "courseId", "academicPeriodId", "groupId", "sessionId", "teachingAssignmentId"]) assert.match(documentation, new RegExp("`" + scopeKey + "`"));
  assert.match(documentation, /no se envían secretos/i);
});

test("el contexto enviado a un proveedor se minimiza y no conserva campos privados", () => {
  const unsafe = { ...context, sensitiveDataAllowed: false as const, apiKey: "no-debe-salir", privatePrompt: "no-debe-salir" } as RatioAiContext & { apiKey: string; privatePrompt: string };
  const safe = toRatioAiSafeContext(unsafe);
  assert.equal("apiKey" in safe, false);
  assert.equal("privatePrompt" in safe, false);
  assert.equal(safe.sensitiveDataAllowed, false);
});
