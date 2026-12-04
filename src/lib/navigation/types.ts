export type NavigationRecord = {
  id: number; parentId: number | null; key: string; label: string; description: string | null;
  href: string | null; iconKey: string | null; moduleSlug: string | null;
  requiredPermission: string | null; sortOrder: number; enabled: boolean;
};

export type NavigationNode = Omit<NavigationRecord, "parentId" | "enabled"> & {
  active: boolean; expanded: boolean; children: NavigationNode[];
};

export type ResolvedNavigation = { key: string; unavailable: boolean; items: NavigationNode[] };
