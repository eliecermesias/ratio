import assert from "node:assert/strict";
import test from "node:test";
import { normalizePlaneaIAMaterialCandidate, withTimeout } from "../../src/lib/planeaia/materials-policy.ts";

test("solo marca verificado un material con procedencia, licencia e identificador", () => {
  assert.equal(normalizePlaneaIAMaterialCandidate({ title: "Guía", materialType: "PDF", sourceUrl: "https://example.test/guia", provenance: "Biblioteca institucional", license: "CC BY", relevanceReason: "Explica el tema", provider: "IES" }).verificationStatus, "VERIFIED");
  assert.equal(normalizePlaneaIAMaterialCandidate({ title: "Video", materialType: "Video", relevanceReason: "Parece relacionado", provider: "Fuente externa" }).verificationStatus, "UNVERIFIED");
});

test("las fuentes de materiales tienen timeout recuperable", async () => {
  let timedOut = false;
  await assert.rejects(() => withTimeout(new Promise<string>(() => undefined), 5, () => { timedOut = true; }), /MATERIAL_SOURCE_TIMEOUT/);
  assert.equal(timedOut, true);
});
