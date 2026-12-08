import assert from "node:assert/strict";
import test from "node:test";
import { isWithinDates, scopeMatches } from "../../src/lib/institutional-authorization-policy.ts";

test("el alcance institucional no permite cruzar programas", () => {
  const resource = { institutionId: 10, programId: 20, courseId: 30 };
  assert.equal(scopeMatches("INSTITUTION", null, resource), true);
  assert.equal(scopeMatches("PROGRAM", 20, resource), true);
  assert.equal(scopeMatches("PROGRAM", 99, resource), false);
  assert.equal(scopeMatches("COURSE", 30, resource), true);
  assert.equal(scopeMatches("COURSE", 31, resource), false);
});

test("la vigencia exige inicio cumplido y final no vencido", () => {
  const now = new Date("2026-12-07T12:00:00Z");
  assert.equal(isWithinDates(new Date("2026-12-07T00:00:00Z"), null, now), true);
  assert.equal(isWithinDates(new Date("2026-12-08T00:00:00Z"), null, now), false);
  assert.equal(isWithinDates(new Date("2026-12-01T00:00:00Z"), new Date("2026-12-07T12:00:00Z"), now), true);
  assert.equal(isWithinDates(new Date("2026-12-01T00:00:00Z"), new Date("2026-12-06T23:59:59Z"), now), false);
});
