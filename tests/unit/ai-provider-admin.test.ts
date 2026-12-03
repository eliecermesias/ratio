import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { setAiProviderEnabled, ProviderAdminError } from "../../src/lib/ai/provider-admin.ts";

function fakeDb(implemented: boolean) {
  const writes: unknown[] = [];
  const audits: unknown[] = [];
  return {
    writes,
    audits,
    db: {
      aiProviderDefinition: {
        findUnique: async () => ({ kind: "OPENAI", capabilities: { implemented } }),
        update: async (args: unknown) => { writes.push(args); },
      },
      auditEvent: { create: async (args: unknown) => { audits.push(args); } },
    },
  };
}

test("el catálogo global solo cambia disponibilidad y audita sin acceder a conexiones", async () => {
  const fixture = fakeDb(true);
  await setAiProviderEnabled(fixture.db as never, 1, "OPENAI", true);
  assert.equal(fixture.writes.length, 1);
  assert.equal(fixture.audits.length, 1);
  assert.doesNotMatch(JSON.stringify([...fixture.writes, ...fixture.audits]), /secret|token|ciphertext/i);
  const action = await readFile(new URL("../../src/app/configuracion/ai-provider-actions.ts", import.meta.url), "utf8");
  assert.match(action, /requireSuperadmin\(\)/);
});

test("no habilita un servicio antes de que su adaptador esté disponible", async () => {
  const fixture = fakeDb(false);
  await assert.rejects(() => setAiProviderEnabled(fixture.db as never, 1, "OPENAI", true), (error: unknown) => error instanceof ProviderAdminError && error.code === "ADAPTER_UNAVAILABLE");
  assert.equal(fixture.writes.length, 0);
});

test("mantiene Copilot desactivado cuando falta la configuración beta local", async () => {
  const writes: unknown[] = [];
  const db = {
    aiProviderDefinition: {
      findUnique: async () => ({ kind: "MICROSOFT_COPILOT", capabilities: { implemented: true, previewOnly: true } }),
      update: async (args: unknown) => { writes.push(args); },
    },
    auditEvent: { create: async () => undefined },
  };
  await assert.rejects(() => setAiProviderEnabled(db as never, 1, "MICROSOFT_COPILOT", true), (error: unknown) => error instanceof ProviderAdminError && error.code === "ADAPTER_UNAVAILABLE");
  assert.equal(writes.length, 0);
});
