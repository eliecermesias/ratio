import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("Configuración académica separa fuente curricular, marco externo y SyllabIA", async () => {
  const page = await readFile(new URL("../../src/app/configuracion/academica/page.tsx", import.meta.url), "utf8");
  const styles = await readFile(new URL("../../src/app/globals.css", import.meta.url), "utf8");
  assert.match(page, /Catálogo curricular y marcos externos/);
  assert.match(page, /Solo lectura/);
  assert.match(page, /Abrir SyllabIA/);
  assert.match(styles, /academic-config-table-wrap/);
  assert.match(styles, /syllabia-catalog-activity/);
});

test("Programas permite parametrizar los elementos visibles de SyllabIA", async () => {
  const page = await readFile(new URL("../../src/app/configuracion/programas/page.tsx", import.meta.url), "utf8");
  const grid = await readFile(new URL("../../src/app/configuracion/programas/program-config-grid.tsx", import.meta.url), "utf8");
  const modal = await readFile(new URL("../../src/app/configuracion/programas/syllabia-element-config-modal.tsx", import.meta.url), "utf8");
  const orderModal = await readFile(new URL("../../src/app/configuracion/programas/syllabia-document-order-modal.tsx", import.meta.url), "utf8");
  const action = await readFile(new URL("../../src/app/configuracion/programas/actions.ts", import.meta.url), "utf8");
  const elements = await readFile(new URL("../../src/lib/syllabia/elements.ts", import.meta.url), "utf8");
  const schema = await readFile(new URL("../../prisma/schema.prisma", import.meta.url), "utf8");
  assert.match(page, /syllabiaElements/);
  assert.match(grid, /Configurar elementos de SyllabIA/);
  assert.doesNotMatch(grid, /<th>SyllabIA<\/th>/);
  assert.match(grid, /data-tooltip="Elementos"/);
  assert.match(grid, /data-tooltip="Orden del documento"/);
  assert.match(grid, /data-tooltip="Asignar director"/);
  assert.match(grid, /SyllabiaElementConfigModal/);
  assert.match(modal, /Elementos visibles en SyllabIA/);
  assert.match(modal, /syllabiaElementOptions/);
  assert.match(modal, /Aceptar/);
  assert.match(action, /saveProgramSyllabiaElements/);
  assert.match(action, /saveProgramSyllabiaElementOrder/);
  assert.match(orderModal, /Orden del documento/);
  assert.match(orderModal, /ChevronUpIcon/);
  assert.match(orderModal, /onDragStart/);
  assert.match(orderModal, /onDrop/);
  assert.match(orderModal, /Bars3Icon/);
  assert.match(elements, /defaultSyllabiaElementCodes/);
  assert.match(schema, /syllabiaElements\s+Json\?/);
});
