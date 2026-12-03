import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  configurationSectionSlugs,
  configurationSections,
} from "../../src/lib/settings/navigation.ts";

test("declara exactamente las ocho secciones en el orden acordado", () => {
  assert.deepEqual(configurationSectionSlugs, [
    "perfil",
    "preferencias",
    "instituciones",
    "notificaciones",
    "accesibilidad",
    "cuenta-seguridad",
    "servicios-ia",
    "moodle-integraciones",
  ]);
  assert.equal(configurationSections.length, 8);
});

test("protege las rutas dedicadas y conserva estados de disponibilidad", async () => {
  const source = await readFile(
    new URL("../../src/app/configuracion/_components/section-page.tsx", import.meta.url),
    "utf8",
  );
  assert.match(source, /if \(!session\?\.user\?\.id\) redirect\("\/auth"\)/);
  assert.match(source, /configurationSection\(slug\)/);
  assert.match(source, /configuration\("plannedIntegration"\)/);
});

test("la cuadrícula sigue siendo adaptable en pantallas pequeñas", async () => {
  const css = await readFile(new URL("../../src/app/globals.css", import.meta.url), "utf8");
  assert.match(css, /@media \(max-width: 600px\)/);
  assert.match(css, /\.settings-index-grid \{ grid-template-columns: 1fr; \}/);
});
