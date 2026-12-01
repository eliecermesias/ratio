import assert from "node:assert/strict";
import test from "node:test";

test("el runner ejecuta pruebas TypeScript", () => {
  assert.equal(["IES", "programa"].join("/"), "IES/programa");
});
