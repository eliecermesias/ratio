import type { NavigationNode, NavigationRecord } from "./types";

export function isSafeInternalHref(href: string | null) {
  return href === null || (href.startsWith("/") && !href.startsWith("//") && !href.includes("\\"));
}

export function resolveNavigation(records: NavigationRecord[], activePath: string, permissions = new Set<string>()): NavigationNode[] {
  const allowed = records.filter(item => item.enabled && isSafeInternalHref(item.href) && (!item.requiredPermission || permissions.has("*") || permissions.has(item.requiredPermission)));
  const byParent = new Map<number | null, NavigationRecord[]>();
  for (const item of allowed) byParent.set(item.parentId, [...(byParent.get(item.parentId) ?? []), item]);
  for (const values of byParent.values()) values.sort((a, b) => a.sortOrder - b.sortOrder || a.key.localeCompare(b.key));
  const visiting = new Set<number>();

  const build = (record: NavigationRecord, lineage = new Set<number>()): NavigationNode | null => {
    if (visiting.has(record.id) || lineage.has(record.id)) return null;
    visiting.add(record.id);
    const nextLineage = new Set(lineage).add(record.id);
    const children = (byParent.get(record.id) ?? []).map(child => build(child, nextLineage)).filter((item): item is NavigationNode => Boolean(item));
    visiting.delete(record.id);
    if (!record.href && children.length === 0) return null;
    const ownActive = Boolean(record.href && (activePath === record.href || (record.href !== "/" && activePath.startsWith(`${record.href}/`))));
    const active = ownActive || children.some(child => child.active);
    return { id: record.id, key: record.key, label: record.label, description: record.description, href: record.href, iconKey: record.iconKey, moduleSlug: record.moduleSlug, requiredPermission: record.requiredPermission, sortOrder: record.sortOrder, active, expanded: active && children.length > 0, children };
  };

  return (byParent.get(null) ?? []).map(item => build(item)).filter((item): item is NavigationNode => Boolean(item));
}
