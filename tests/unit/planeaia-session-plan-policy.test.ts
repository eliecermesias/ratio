import assert from "node:assert/strict";
import test from "node:test";
import { assertSessionPlanCanBeShared, parsePlaneaIASessionPlanProposal } from "../../src/lib/planeaia/session-plan-policy.ts";

test("parsea una propuesta estructurada y conserva secuencia y restricciones", () => {
  const proposal = parsePlaneaIASessionPlanProposal("```json\n{\"objective\":\"Aplicar conceptos\",\"sequence\":[{\"activity\":\"Demostración\",\"minutes\":20,\"methodology\":\"Guiada\"}],\"materials\":[\"Guía\"],\"formativeAssessment\":\"Ticket de salida\",\"constraints\":[\"Revisar disponibilidad\"]}\n```");
  assert.equal(proposal.sequence[0]?.minutes, 20);
  assert.deepEqual(proposal.constraints, ["Revisar disponibilidad"]);
});

test("rechaza propuestas incompletas y compartir sin revisión", () => {
  assert.throws(() => parsePlaneaIASessionPlanProposal("{\"objective\":\"Solo objetivo\"}"), /incompleta/);
  assert.throws(() => assertSessionPlanCanBeShared("DRAFT", null), /revisada/);
  assert.equal(assertSessionPlanCanBeShared("APPROVED", new Date()), true);
});
