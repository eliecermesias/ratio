import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const component = readFileSync(new URL("../../src/app/planeaia/planeaia-calendar.tsx", import.meta.url), "utf8");
const styles = readFileSync(new URL("../../src/app/globals.css", import.meta.url), "utf8");
const readonlyTable = readFileSync(new URL("../../src/app/planeaia/programacion-table.tsx", import.meta.url), "utf8");

test("el calendario docente usa modal extensible y recurrencia semanal", () => {
  assert.match(component, /locale=(?:&quot;|\\")es(?:&quot;|\\")/);
  assert.match(component, /<dialog/);
  assert.match(component, /onCancel=/);
  assert.match(component, /Repetir cada semana/);
  assert.match(component, /Personalizar campos del formulario/);
  assert.match(component, /Agregar campo/);
  assert.match(component, /aria-haspopup="dialog"/);
  assert.match(component, /Guardar disponibilidad/);
});

test("la experiencia aplica criterios UI/UX de foco, touch y responsive", () => {
  assert.match(styles, /min-height: 44px/);
  assert.match(styles, /focus-visible/);
  assert.match(styles, /@media \(max-width: 640px\)/);
  assert.match(styles, /prefers-reduced-motion/);
  assert.match(styles, /grid-template-columns: 1fr/);
});

test("la consulta de programación permanece en modo lectura y es responsive", () => {
  assert.match(readonlyTable, /modo lectura/);
  assert.match(readonlyTable, /Buscar horarios/);
  assert.match(readonlyTable, /caption className="sr-only"/);
  assert.doesNotMatch(readonlyTable, /onClick=.*(Editar|Aprobar|Rechazar)/);
  assert.match(styles, /planeaia-readonly-table/);
});
