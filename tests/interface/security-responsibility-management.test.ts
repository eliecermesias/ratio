import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("expone la gestión de responsabilidades con tabla, paginación y modales accesibles", async () => {
  const source = await readFile(new URL("../../src/app/seguridad/responsibility-management.tsx", import.meta.url), "utf8");
  assert.match(source, /ResponsibilityManagement/);
  assert.match(source, /aria-label="Paginación de responsabilidades"/);
  assert.match(source, /<dialog/);
  assert.match(source, /permissionId/);
  assert.match(source, /Módulo/);
  assert.match(source, /window\.confirm/);
});

test("permite editar responsabilidades de perfiles institucionales y conserva selecciones", async () => {
  const source = await readFile(new URL("../../src/app/seguridad/profile-responsibility-editor.tsx", import.meta.url), "utf8");
  assert.match(source, /currentIds/);
  assert.match(source, /syncProfileResponsibilitiesAction/);
  assert.match(source, /showModal/);
  assert.match(source, /responsibilityId/);
});

test("la resolución de permisos usa responsabilidades activas y relaciones normalizadas", async () => {
  const source = await readFile(new URL("../../src/lib/institutional-authorization.ts", import.meta.url), "utf8");
  assert.match(source, /isActive: true/);
  assert.match(source, /permissionLinks/);
  assert.doesNotMatch(source, /responsibility\.permissions/);
});

test("la asignación de perfiles muestra conflictos de cargo sin respuesta 500", async () => {
  const picker = await readFile(new URL("../../src/app/seguridad/security-profile-picker.tsx", import.meta.url), "utf8");
  const actions = await readFile(new URL("../../src/app/seguridad/actions.ts", import.meta.url), "utf8");
  const governance = await readFile(new URL("../../src/lib/security-governance.ts", import.meta.url), "utf8");
  assert.match(picker, /onSubmit/);
  assert.match(picker, /notifyTableError/);
  assert.match(actions, /return \{ ok: false as const, error/);
  assert.match(governance, /Revoca ese perfil antes de asignar uno nuevo/);
});

test("la vista respeta la accesibilidad de movimiento reducido", async () => {
  const css = await readFile(new URL("../../src/app/globals.css", import.meta.url), "utf8");
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /security-management-dialog/);
});
