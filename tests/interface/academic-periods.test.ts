import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("los períodos ofrecen edición inline accesible y eliminación segura", async () => {
  const component = await readFile(new URL("../../src/app/configuracion/periodos/period-config-grid.tsx", import.meta.url), "utf8");
  const actions = await readFile(new URL("../../src/app/configuracion/periodos/actions.ts", import.meta.url), "utf8");
  assert.match(component, /Doble clic o Enter para editar/);
  assert.match(component, /data-edit-key=/);
  assert.match(component, /onKeyDown=\{finishOnKey\}/);
  assert.match(component, /Eliminar/);
  assert.match(actions, /export async function deleteAcademicPeriod/);
  assert.match(actions, /_count: \{ select:/);
  assert.match(actions, /Archívalo para conservar su historial/);
});
