import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("sidebar y topbars consumen navegación persistente accesible", async () => {
  const dashboard = await readFile(new URL("../../src/app/dashboard/dashboard.tsx", import.meta.url), "utf8");
  const modulePage = await readFile(new URL("../../src/app/modulos/[slug]/page.tsx", import.meta.url), "utf8");
  const component = await readFile(new URL("../../src/components/dynamic-navigation.tsx", import.meta.url), "utf8");
  assert.match(dashboard, /key: "global-sidebar"/);
  assert.match(modulePage, /`module-topbar:\$\{academicModule\.slug\}`/);
  assert.match(modulePage, /permanentRedirect\("\/modulos\/impactia"\)/);
  assert.match(component, /aria-expanded/);
  assert.match(component, /aria-current/);
  assert.match(component, /variant: "sidebar" \| "topbar"/);
});

test("los dashboards declaran los ocho temas y logos de display", async () => {
  const catalog = await readFile(new URL("../../src/lib/academic-modules.ts", import.meta.url), "utf8");
  const styles = await readFile(new URL("../../src/app/globals.css", import.meta.url), "utf8");
  for (const slug of ["curricia", "syllabia", "planeaia", "generaia", "evalia", "impactia", "governia", "vitaeia"]) assert.match(catalog, new RegExp(`slug: "${slug}"`));
  assert.match(styles, /module-theme-govern/);
  assert.match(styles, /module-theme-vitae/);
  assert.match(styles, /dashboard-module-tooltip strong/);
});
