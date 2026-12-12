import { prisma } from "../prisma.ts";
import { resolveNavigation } from "./resolver.ts";
import type { NavigationRecord, ResolvedNavigation } from "./types";

const cache = new Map<string, { expiresAt: number; records: NavigationRecord[] }>();
const CACHE_TTL_MS = 30_000;

export function invalidateNavigationCache() { cache.clear(); }

async function readMenu(key: string) {
  const cached = cache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.records;
  const menu = await prisma.navigationMenu.findFirst({ where: { key, enabled: true }, include: { items: true } });
  if (!menu) return null;
  const records: NavigationRecord[] = menu.items.map(item => ({ id: item.id, parentId: item.parentId, key: item.key, label: item.label, description: item.description, href: item.moduleSlug === "syllabia" ? "/syllabia" : item.href, iconKey: item.iconKey, moduleSlug: item.moduleSlug, requiredPermission: item.requiredPermission, sortOrder: item.sortOrder, enabled: item.enabled }));
  cache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, records });
  return records;
}

const safeSidebar: NavigationRecord[] = [
  { id: -1, parentId: null, key: "home", label: "Inicio", description: null, href: "/dashboard", iconKey: "home", moduleSlug: null, requiredPermission: null, sortOrder: 0, enabled: true },
  { id: -2, parentId: null, key: "account", label: "Cuenta y seguridad", description: null, href: "/configuracion/cuenta-seguridad", iconKey: "shield", moduleSlug: null, requiredPermission: null, sortOrder: 1, enabled: true },
];

export async function getResolvedNavigation({ key, activePath, permissions = new Set<string>(), fallback = false }: { key: string; activePath: string; permissions?: Set<string>; fallback?: boolean }): Promise<ResolvedNavigation> {
  try {
    const records = await readMenu(key);
    if (!records) return { key, unavailable: true, items: fallback ? resolveNavigation(safeSidebar, activePath, permissions) : [] };
    return { key, unavailable: false, items: resolveNavigation(records, activePath, permissions) };
  } catch (error) {
    console.error("No fue posible resolver la navegación", { key, error: error instanceof Error ? error.message : "unknown" });
    return { key, unavailable: true, items: fallback ? resolveNavigation(safeSidebar, activePath, permissions) : [] };
  }
}
