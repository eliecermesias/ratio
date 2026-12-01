import assert from "node:assert/strict";
import test from "node:test";
import { shouldArchiveAffiliation } from "../../src/lib/catalog/affiliation-archive-policy.ts";

test("sin datos académicos propios, el vínculo se retira sin archivarse", () => {
  assert.equal(shouldArchiveAffiliation(false, [false, false]), false);
});

test("datos académicos de la IES archivan la asociación personal", () => {
  assert.equal(shouldArchiveAffiliation(true, [false, false]), true);
});

test("datos de cualquiera de los programas asociados archivan la asociación", () => {
  assert.equal(shouldArchiveAffiliation(false, [false, true]), true);
});

test("sin programas asociados y sin datos de IES, no se archiva", () => {
  assert.equal(shouldArchiveAffiliation(false, []), false);
});
