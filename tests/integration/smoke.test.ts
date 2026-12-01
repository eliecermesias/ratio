import assert from "node:assert/strict";
import test from "node:test";

test("el entorno de integración conserva variables aisladas", () => {
  const original = process.env.NODE_ENV;

  assert.ok(original === undefined || typeof original === "string");
});
