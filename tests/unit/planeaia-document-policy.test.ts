import assert from "node:assert/strict";
import test from "node:test";
import { buildPlaneaIAResourceDocumentContent, validatePlaneaIARecipient } from "../../src/lib/planeaia/document-policy.ts";

test("el destinatario exige nombre y valida correo inline", () => {
  assert.equal(validatePlaneaIARecipient({ fullName: "" }).ok, false);
  assert.equal(validatePlaneaIARecipient({ fullName: "Ana Pérez", email: "ana@universidad.edu" }).ok, true);
  assert.equal(validatePlaneaIARecipient({ fullName: "Ana Pérez", email: "correo inválido" }).ok, false);
});

test("el documento conserva una fotografía reproducible de la solicitud", () => {
  const content = buildPlaneaIAResourceDocumentContent({ requestId: 7, requestUpdatedAt: new Date("2026-12-17T10:00:00Z"), status: "APPROVED", program: "Ingeniería", course: "Física", period: "2026-2", justification: "Práctica de laboratorio", requester: "Docente", items: [{ name: "Multímetro", category: "INSTRUMENT", quantity: 2, unit: "unidad", neededFrom: null, neededUntil: null }], recipient: { fullName: "Decanatura", organization: "Facultad de Ingeniería" } });
  assert.equal(content.schemaVersion, "planeaia-resource-document.v1");
  assert.equal(content.generatedFrom.requestId, 7);
  assert.equal(content.request.resources[0].name, "Multímetro");
  assert.equal(content.recipient?.fullName, "Decanatura");
});
