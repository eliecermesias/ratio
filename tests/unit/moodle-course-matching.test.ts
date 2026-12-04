import test from "node:test";
import assert from "node:assert/strict";
import { findUniqueProgramCodeMatch } from "../../src/lib/moodle/course-matching.ts";

test("sugiere programa por código SNIES o registro único sin vincular automáticamente", () => {
  const programs = [{ id: 7, sniesCode: "12345", uniqueRegistration: "RES-55" }, { id: 8, sniesCode: "77777", uniqueRegistration: null }];
  assert.deepEqual(findUniqueProgramCodeMatch(" res 55 ", programs), { status: "MATCH", programId: 7 });
  assert.deepEqual(findUniqueProgramCodeMatch("12345", programs), { status: "MATCH", programId: 7 });
});

test("no elige automáticamente una coincidencia ambigua o inexistente", () => {
  const programs = [{ id: 7, sniesCode: "A-1", uniqueRegistration: "A1" }, { id: 8, sniesCode: "A1", uniqueRegistration: null }];
  assert.deepEqual(findUniqueProgramCodeMatch("A1", programs), { status: "AMBIGUOUS", programId: null });
  assert.deepEqual(findUniqueProgramCodeMatch("missing", programs), { status: "NONE", programId: null });
});
