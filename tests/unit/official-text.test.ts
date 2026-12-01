import assert from "node:assert/strict";
import test from "node:test";

import { hasCorruptedOfficialText, repairOfficialText } from "../../src/lib/catalog/official-text.ts";

test("repara los caracteres dañados del catálogo oficial", () => {
  const samples = new Map([
    ["INGENIERO ELECTR¿NICO", "INGENIERO ELECTRÓNICO"],
    ["GESTI¿N DE TECNOLOG¿AS DE LA INFORMACI¿N", "GESTIÓN DE TECNOLOGÍAS DE LA INFORMACIÓN"],
    ["DISE¿O Y PRODUCCI¿N", "DISEÑO Y PRODUCCIÓN"],
    ["Kil¿metro 12 V¿a Puerto L¿pez", "Kilómetro 12 Vía Puerto López"],
    ["COMUNICADOR SOCIAL ¿ PERIODISTA", "COMUNICADOR SOCIAL – PERIODISTA"],
  ]);

  for (const [broken, expected] of samples) {
    const repaired = repairOfficialText(broken);
    assert.equal(repaired, expected);
    assert.equal(hasCorruptedOfficialText(repaired), false);
  }
});
