import "dotenv/config";
import assert from "node:assert/strict";
import test from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client.ts";

const connectionString = process.env.DATABASE_URL;
const prisma = connectionString ? new PrismaClient({ adapter: new PrismaPg({ connectionString }) }) : undefined;

test("el seed crea un sidebar y ocho menús superiores independientes", { skip: !prisma }, async () => {
  const menus = await prisma!.navigationMenu.findMany({ include: { items: true }, orderBy: { key: "asc" } });
  assert.equal(menus.filter(menu => menu.key === "global-sidebar").length, 1);
  const topbars = menus.filter(menu => menu.scope === "MODULE_TOPBAR");
  assert.equal(topbars.length, 8);
  assert.equal(new Set(topbars.map(menu => menu.moduleSlug)).size, 8);
  for (const menu of topbars) assert.ok(menu.items.length >= 4, menu.key);
  const global = menus.find(menu => menu.key === "global-sidebar")!;
  assert.equal(global.items.filter(entry => entry.moduleSlug).length, 8);
});

test("las claves persistentes son únicas dentro de cada menú", { skip: !prisma }, async () => {
  const menus = await prisma!.navigationMenu.findMany({ include: { items: true } });
  for (const menu of menus) assert.equal(new Set(menu.items.map(item => item.key)).size, menu.items.length, menu.key);
});

test("la invalidación descarta la navegación almacenada en caché", { skip: !prisma }, async () => {
  const { getResolvedNavigation, invalidateNavigationCache } = await import("../../src/lib/navigation/repository.ts");
  const home = await prisma!.navigationItem.findFirstOrThrow({ where: { key: "home", menu: { key: "global-sidebar" } } });
  const original = home.label;
  await getResolvedNavigation({ key: "global-sidebar", activePath: "/dashboard", fallback: true });
  try {
    await prisma!.navigationItem.update({ where: { id: home.id }, data: { label: "Inicio actualizado" } });
    const cached = await getResolvedNavigation({ key: "global-sidebar", activePath: "/dashboard", fallback: true });
    assert.equal(cached.items[0].label, original);
    invalidateNavigationCache();
    const refreshed = await getResolvedNavigation({ key: "global-sidebar", activePath: "/dashboard", fallback: true });
    assert.equal(refreshed.items[0].label, "Inicio actualizado");
  } finally {
    await prisma!.navigationItem.update({ where: { id: home.id }, data: { label: original } });
    invalidateNavigationCache();
  }
});
