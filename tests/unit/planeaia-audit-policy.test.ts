import assert from "node:assert/strict";
import test from "node:test";
import { assertPlaneaIAAuditChangesSafe } from "../../src/lib/planeaia/audit-policy.ts";

test("la auditoría de PlaneaIA acepta metadatos operativos minimizados", () => {
  assert.equal(assertPlaneaIAAuditChangesSafe({ requestId: 12, status: "IN_REVIEW", resultCount: 3, nested: { reviewed: true } }), true);
});

test("la auditoría rechaza secretos, credenciales e historial privado", () => {
  assert.throws(() => assertPlaneaIAAuditChangesSafe({ prompt: "texto privado" }), /auditoría/);
  assert.throws(() => assertPlaneaIAAuditChangesSafe({ providerApiKey: "secret" }), /auditoría/);
  assert.throws(() => assertPlaneaIAAuditChangesSafe({ nested: { password: "secret" } }), /auditoría/);
});
