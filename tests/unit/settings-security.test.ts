import assert from "node:assert/strict";
import { randomBytes, scryptSync } from "node:crypto";
import test from "node:test";
import { AccountSecurityError, changeOwnPassword, getOwnAccessMethods } from "../../src/lib/settings/security.ts";

const hashPassword = (password: string) => { const salt = randomBytes(16).toString("hex"); return `scrypt$${salt}$${scryptSync(password, salt, 64).toString("hex")}`; };

function fakeDb(passwordHash: string | null, providers: string[] = []) {
  const writes: unknown[] = [];
  const audits: unknown[] = [];
  const db = {
    user: {
      findUnique: async () => ({ id: 1, passwordHash, accounts: providers.map((provider) => ({ provider })) }),
      updateMany: async (args: unknown) => { writes.push(args); return { count: 1 }; },
    },
    auditEvent: { create: async (args: unknown) => { audits.push(args); return {}; } },
  };
  return { db, writes, audits };
}

test("consulta métodos locales, federados y mixtos sin devolver tokens", async () => {
  const local = await getOwnAccessMethods(fakeDb("hash").db as never, 1);
  const federated = await getOwnAccessMethods(fakeDb(null, ["google"]).db as never, 1);
  const mixed = await getOwnAccessMethods(fakeDb("hash", ["google", "microsoft-entra-id"]).db as never, 1);
  assert.deepEqual(local, { hasLocalPassword: true, providers: [] });
  assert.deepEqual(federated, { hasLocalPassword: false, providers: ["google"] });
  assert.deepEqual(mixed, { hasLocalPassword: true, providers: ["google", "microsoft-entra-id"] });
});

test("cambia contraseña solo tras verificar la actual y audita sin incluirla", async () => {
  const currentHash = hashPassword("Contrasena-actual-123");
  const fixture = fakeDb(currentHash);
  await assert.rejects(() => changeOwnPassword(fixture.db as never, 1, "incorrecta", "Contrasena-nueva-123"), (error: unknown) => error instanceof AccountSecurityError && error.code === "CURRENT_PASSWORD_INCORRECT");
  await changeOwnPassword(fixture.db as never, 1, "Contrasena-actual-123", "Contrasena-nueva-123");
  assert.equal(fixture.writes.length, 1);
  assert.equal(fixture.audits.length, 1);
  assert.doesNotMatch(JSON.stringify(fixture.audits), /Contrasena-/);
});
