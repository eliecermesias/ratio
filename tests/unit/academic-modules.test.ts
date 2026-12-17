import assert from "node:assert/strict";
import test from "node:test";
import { academicModules } from "../../src/lib/academic-modules.ts";

test("el catálogo canónico contiene exactamente los ocho módulos", () => {
  assert.deepEqual(academicModules.map(module => module.slug), ["curricia", "syllabia", "planeaia", "generaia", "evalia", "impactia", "governia", "vitaeia"]);
  assert.ok(academicModules.every(module =>
    (module.slug === "syllabia" ? module.route === "/syllabia" : module.route === `/modulos/${module.slug}`)
      && module.assets.compact.endsWith(`${module.slug}.png`),
  ));
  assert.equal(academicModules.some(module => String(module.name) === "AnalytIA"), false);
});
