import assert from "node:assert/strict";
import test from "node:test";
import { validateDependencyEdge } from "../../src/lib/curricia/graph.ts";
import { canTransitionDocument } from "../../src/lib/curricia/document-state.ts";

test("CurricIA rechaza auto-relaciones y ciclos", () => {
  const courses = new Set([1, 2, 3]);
  assert.throws(() => validateDependencyEdge(courses, [], 1, 1), /sí mismo/);
  assert.throws(() => validateDependencyEdge(courses, [{ prerequisiteCourseId: 1, dependentCourseId: 2 }], 2, 1), /ciclo/);
});

test("CurricIA permite correquisito sin convertirlo en ciclo", () => {
  assert.doesNotThrow(() => validateDependencyEdge(new Set([1, 2]), [], 1, 2, "COREQUISITE"));
});

test("CurricIA conserva el flujo de estados de documentos", () => {
  assert.equal(canTransitionDocument("DRAFT", "IN_REVIEW"), true);
  assert.equal(canTransitionDocument("ARCHIVED", "CURRENT"), false);
  assert.equal(canTransitionDocument("CURRENT", "ARCHIVED"), false);
});
