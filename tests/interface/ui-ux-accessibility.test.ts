import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("la base UI expone tokens, foco visible y reduced motion", async () => {
  const styles = await readFile(new URL("../../src/app/globals.css", import.meta.url), "utf8");
  const dashboard = await readFile(new URL("../../src/app/dashboard/dashboard.tsx", import.meta.url), "utf8");
  assert.match(styles, /--color-focus:/);
  assert.match(styles, /focus-visible/);
  assert.match(styles, /prefers-reduced-motion/);
  assert.match(styles, /min-height: 46px/);
  assert.match(dashboard, /skip-link/);
  assert.doesNotMatch(dashboard, /<span>👋<\/span>/);
});

test("el autocomplete institucional ofrece navegación de teclado y opción activa", async () => {
  const grid = await readFile(new URL("../../src/app/configuracion/instituciones/institution-catalog-grid.tsx", import.meta.url), "utf8");
  assert.match(grid, /aria-activedescendant/);
  assert.match(grid, /ArrowDown/);
  assert.match(grid, /ArrowUp/);
  assert.match(grid, /event\.key==="Enter"/);
  assert.match(grid, /role="listbox"/);
});

test("el dashboard ofrece sidebar contraíble y navegación móvil accesible", async () => {
  const styles = await readFile(new URL("../../src/app/globals.css", import.meta.url), "utf8");
  const sidebar = await readFile(new URL("../../src/app/dashboard/responsive-sidebar.tsx", import.meta.url), "utf8");
  assert.match(sidebar, /aria-controls="dashboard-sidebar"/);
  assert.match(sidebar, /aria-expanded=\{mobileOpen\}/);
  assert.match(sidebar, /event\.key === "Escape"/);
  assert.match(sidebar, /Expandir barra lateral/);
  assert.match(sidebar, /Contraer barra lateral/);
  assert.match(styles, /\.dashboard-shell-frame\.sidebar-collapsed/);
  assert.match(styles, /\.dashboard-sidebar\.mobile-open/);
  assert.match(styles, /max-width: 820px/);
});

test("la navegación móvil evita duplicados y las instituciones tienen presentación compacta", async () => {
  const styles = await readFile(new URL("../../src/app/globals.css", import.meta.url), "utf8");
  const dashboard = await readFile(new URL("../../src/app/dashboard/dashboard.tsx", import.meta.url), "utf8");
  const institutions = await readFile(new URL("../../src/app/configuracion/instituciones/associated-institutions-context.tsx", import.meta.url), "utf8");
  const navigation = await readFile(new URL("../../src/components/dynamic-navigation.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(dashboard, /className="mobile-institutions-link"/);
  assert.match(dashboard, /mobile-page-context/);
  assert.match(institutions, /data-label="Institución"/);
  assert.match(institutions, /data-label="Acciones"/);
  assert.match(styles, /associated-institutions-table thead \{ display: none; \}/);
  assert.match(styles, /mobile-page-context/);
  assert.match(navigation, /@heroicons\/react\/24\/outline/);
  assert.match(navigation, /data-tooltip=\{item\.label\}/);
});

test("el rail colapsado conserva iconos visibles y tooltips completos", async () => {
  const styles = await readFile(new URL("../../src/app/globals.css", import.meta.url), "utf8");
  const navigation = await readFile(new URL("../../src/components/dynamic-navigation.tsx", import.meta.url), "utf8");
  assert.match(styles, /sidebar-collapsed \{ grid-template-columns: 96px 1fr/);
  assert.match(styles, /sidebar-collapsed \.dynamic-navigation-sidebar \.dynamic-nav-label/);
  assert.match(styles, /sidebar-collapsed \.dynamic-navigation-sidebar \[data-tooltip\]::after/);
  assert.match(navigation, /className="dynamic-nav-label"/);
  assert.doesNotMatch(navigation, /glyphs:/);
});

test("la estrategia responsive declara la matriz canonical de viewports", async () => {
  const styles = await readFile(new URL("../../src/app/globals.css", import.meta.url), "utf8");
  const matrix = await readFile(new URL("../../docs/ui-ux-responsive-matrix.md", import.meta.url), "utf8");
  assert.match(styles, /--breakpoint-sm: 375px/);
  assert.match(styles, /--breakpoint-md: 768px/);
  assert.match(styles, /--breakpoint-lg: 1024px/);
  assert.match(styles, /--breakpoint-xl: 1440px/);
  assert.match(styles, /max-width: 1440px/);
  assert.match(matrix, /375 px/);
  assert.match(matrix, /1440 px/);
});

