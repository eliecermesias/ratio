import assert from "node:assert/strict";
import test from "node:test";
import { assertPlaneaIAInstitutionScope, assertPlaneaIAResourceRequestTransition, PlaneaIAServiceError } from "../../src/lib/planeaia/policy.ts";

test("las transiciones de solicitudes respetan el flujo y bloquean decisiones terminales", () => {
  assert.equal(assertPlaneaIAResourceRequestTransition("DRAFT", "SUBMITTED"), "SUBMITTED");
  assert.equal(assertPlaneaIAResourceRequestTransition("IN_REVIEW", "APPROVED_WITH_CHANGES"), "APPROVED_WITH_CHANGES");
  assert.throws(() => assertPlaneaIAResourceRequestTransition("DRAFT", "APPROVED"), (error: unknown) => error instanceof PlaneaIAServiceError && error.code === "INVALID_TRANSITION");
  assert.throws(() => assertPlaneaIAResourceRequestTransition("APPROVED", "IN_REVIEW"), (error: unknown) => error instanceof PlaneaIAServiceError && error.code === "INVALID_TRANSITION");
});

test("el alcance exige identificadores positivos", () => {
  assert.equal(assertPlaneaIAInstitutionScope([421, 10, 20, 30]), true);
  assert.throws(() => assertPlaneaIAInstitutionScope([421, undefined, 0]), (error: unknown) => error instanceof PlaneaIAServiceError && error.code === "INVALID_SCOPE");
  assert.throws(() => assertPlaneaIAInstitutionScope([]), (error: unknown) => error instanceof PlaneaIAServiceError && error.code === "INVALID_SCOPE");
});
