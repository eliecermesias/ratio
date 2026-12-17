import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("el selector institucional inicia vacío y busca solo después de escribir", async () => {
  const page = await readFile(new URL("../../src/app/seleccionar-ies/page.tsx", import.meta.url), "utf8");
  const selector = await readFile(new URL("../../src/app/seleccionar-ies/institution-selector.tsx", import.meta.url), "utf8");
  const actions = await readFile(new URL("../../src/app/seleccionar-ies/actions.ts", import.meta.url), "utf8");
  assert.match(page, /InstitutionSelector institutions=\{\[\]\}/);
  assert.match(page, /take: 1/);
  assert.match(selector, /const hasQuery = localQuery\.length >= 2/);
  assert.match(selector, /const filteredInstitutions = hasQuery \?/);
  assert.match(actions, /normalized\.length < 2/);
});
