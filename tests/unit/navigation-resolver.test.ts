import assert from "node:assert/strict";
import test from "node:test";
import { isSafeInternalHref, resolveNavigation } from "../../src/lib/navigation/resolver.ts";
import type { NavigationRecord } from "../../src/lib/navigation/types.ts";

const item = (values: Partial<NavigationRecord> & Pick<NavigationRecord, "id" | "key" | "label">): NavigationRecord => ({ parentId: null, description: null, href: null, iconKey: null, moduleSlug: null, requiredPermission: null, sortOrder: 0, enabled: true, ...values });

test("resuelve jerarquía, permisos, orden y ruta activa", () => {
  const tree = resolveNavigation([
    item({ id: 1, key: "settings", label: "Configuración" }),
    item({ id: 3, parentId: 1, key: "admin", label: "Administración", href: "/configuracion/admin", requiredPermission: "admin", sortOrder: 2 }),
    item({ id: 2, parentId: 1, key: "profile", label: "Perfil", href: "/configuracion/perfil", sortOrder: 1 }),
  ], "/configuracion/perfil/detalle");
  assert.equal(tree.length, 1);
  assert.equal(tree[0].expanded, true);
  assert.deepEqual(tree[0].children.map(child => child.key), ["profile"]);
  assert.equal(tree[0].children[0].active, true);
});

test("elimina agrupadores vacíos, ciclos y rutas externas", () => {
  const tree = resolveNavigation([
    item({ id: 1, key: "empty", label: "Vacío" }),
    item({ id: 2, parentId: 3, key: "cycle-a", label: "A" }),
    item({ id: 3, parentId: 2, key: "cycle-b", label: "B" }),
    item({ id: 4, key: "external", label: "Externo", href: "https://example.com" }),
  ], "/");
  assert.deepEqual(tree, []);
  assert.equal(isSafeInternalHref("//example.com"), false);
});
