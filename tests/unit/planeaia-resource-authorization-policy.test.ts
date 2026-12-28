import assert from "node:assert/strict";
import test from "node:test";
import { assertPlaneaIAResourceDecisionAuthorization } from "../../src/lib/planeaia/resource-authorization-policy.ts";

const director = [{ code: "DIRECTOR_PROGRAMA", scopeType: "PROGRAM", scopeId: 10 }];
const decano = [{ code: "DECANO", scopeType: "FACULTY", scopeId: 20 }];

test("el director decide solicitudes ordinarias de su programa", () => {
  assert.equal(assertPlaneaIAResourceDecisionAuthorization({ responsibilities: director, programId: 10, facultyId: 20, toStatus: "APPROVED", mode: "ORDINARY" }), "DIRECTOR_PROGRAM");
  assert.throws(() => assertPlaneaIAResourceDecisionAuthorization({ responsibilities: director, programId: 11, facultyId: 20, toStatus: "APPROVED", mode: "ORDINARY" }), /director responsable/);
});

test("decanatura solo consulta y no obtiene mutaciones", () => {
  assert.throws(() => assertPlaneaIAResourceDecisionAuthorization({ responsibilities: decano, programId: 10, facultyId: 20, toStatus: "APPROVED_WITH_CHANGES", mode: "EXCEPTION", note: "Seguimiento de facultad." }), /acceso de consulta/);
});

test("vicerrectoría no obtiene permisos de mutación por la vista agregada", () => {
  assert.throws(() => assertPlaneaIAResourceDecisionAuthorization({ responsibilities: [{ code: "VICERRECTOR_ACADEMICO", scopeType: "INSTITUTION", scopeId: null }], programId: 10, facultyId: 20, toStatus: "APPROVED", mode: "ORDINARY" }), /director responsable/);
});
