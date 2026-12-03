import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { resolveLocale } from "../../src/i18n/locale.ts";
import { SUPPORTED_LOCALES } from "../../src/lib/settings/service.ts";
import { formatSettingsDateTime } from "../../src/lib/settings/locale-format.ts";

function keys(value: unknown, prefix = ""): string[] {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [prefix];
  return Object.entries(value).flatMap(([key, child]) => keys(child, prefix ? `${prefix}.${key}` : key));
}

test("el idioma inicial es es-CO, se restaura el valor guardado y rechaza valores desconocidos", () => {
  assert.equal(resolveLocale(), "es-CO");
  assert.equal(resolveLocale(undefined, "en"), "en");
  assert.equal(resolveLocale("en", "es-CO"), "en");
  assert.equal(resolveLocale("fr", "en"), "en");
  assert.deepEqual(SUPPORTED_LOCALES, ["es-CO", "en"]);
});

test("los catálogos español e inglés tienen exactamente las mismas claves", async () => {
  const [spanish, english] = await Promise.all([
    readFile(new URL("../../src/messages/es-CO.json", import.meta.url), "utf8").then(JSON.parse),
    readFile(new URL("../../src/messages/en.json", import.meta.url), "utf8").then(JSON.parse),
  ]);
  assert.deepEqual(keys(spanish).sort(), keys(english).sort());
});

test("formatea fechas y horas según el idioma elegido", () => {
  const date = "2026-12-02T15:30:00.000Z";
  const spanish = formatSettingsDateTime(date, "es-CO");
  const english = formatSettingsDateTime(date, "en");
  assert.notEqual(spanish, english);
  assert.match(spanish, /2026/);
  assert.match(english, /2026/);
});
