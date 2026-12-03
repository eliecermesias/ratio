import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import {
  AesGcmSecretStore,
  publicSecretMetadata,
} from "../../src/lib/security/secret-store.ts";

const context = { ownerId: "user-1", purpose: "ai:openai" };

test("cifra y descifra ligado al propietario y finalidad", () => {
  const store = new AesGcmSecretStore({ v1: randomBytes(32) }, "v1");
  const encrypted = store.encrypt("sk-super-secreta", context);

  assert.equal(store.decrypt(encrypted, context), "sk-super-secreta");
  assert.throws(
    () => store.decrypt(encrypted, { ...context, ownerId: "user-2" }),
    /No fue posible descifrar/,
  );
});

test("rechaza una llave incorrecta", () => {
  const first = new AesGcmSecretStore({ v1: randomBytes(32) }, "v1");
  const second = new AesGcmSecretStore({ v1: randomBytes(32) }, "v1");
  const encrypted = first.encrypt("token", context);

  assert.throws(() => second.decrypt(encrypted, context), /descifrar/);
});

test("rota a la llave activa y conserva el valor", () => {
  const oldKey = randomBytes(32);
  const newKey = randomBytes(32);
  const oldStore = new AesGcmSecretStore({ v1: oldKey }, "v1");
  const rotatingStore = new AesGcmSecretStore({ v1: oldKey, v2: newKey }, "v2");
  const rotated = rotatingStore.rotate(oldStore.encrypt("token", context), context);

  assert.equal(rotated.keyVersion, "v2");
  assert.equal(rotatingStore.decrypt(rotated, context), "token");
});

test("los metadatos públicos nunca serializan el secreto", () => {
  const store = new AesGcmSecretStore({ v1: randomBytes(32) }, "v1");
  const encrypted = store.encrypt("no-debe-salir", context);
  const serialized = JSON.stringify(publicSecretMetadata(encrypted));

  assert.deepEqual(JSON.parse(serialized), { configured: true, keyVersion: "v1" });
  assert.doesNotMatch(serialized, /no-debe-salir|ciphertext|authTag|iv/);
});
