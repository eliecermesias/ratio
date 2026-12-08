"use client";

import Link from "next/link";
import { useState } from "react";
import type { ComponentType, SVGProps } from "react";
import {
  AcademicCapIcon,
  AdjustmentsHorizontalIcon,
  BellIcon,
  BookOpenIcon,
  BuildingOffice2Icon,
  ChartBarIcon,
  Cog6ToothIcon,
  DocumentTextIcon,
  EyeIcon,
  HomeIcon,
  InformationCircleIcon,
  PuzzlePieceIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UserCircleIcon,
} from "@heroicons/react/24/outline";
import { academicModules } from "@/lib/academic-modules";
import type { NavigationNode } from "@/lib/navigation/types";
import { ModuleLogo } from "./module-logo";

const navigationIcons: Record<
  string,
  ComponentType<SVGProps<SVGSVGElement>>
> = {
  home: HomeIcon,
  settings: Cog6ToothIcon,
  user: UserCircleIcon,
  shield: ShieldCheckIcon,
  building: BuildingOffice2Icon,
  bell: BellIcon,
  eye: EyeIcon,
  sparkles: SparklesIcon,
  reports: ChartBarIcon,
  document: DocumentTextIcon,
  book: BookOpenIcon,
  academic: AcademicCapIcon,
  adjustments: AdjustmentsHorizontalIcon,
  puzzle: PuzzlePieceIcon,
};

function NavItem({
  item,
  variant,
  openGroupKey,
  onToggleGroup,
}: {
  item: NavigationNode;
  variant: "sidebar" | "topbar";
  openGroupKey: string | null;
  onToggleGroup: (key: string) => void;
}) {
  const open =
    variant === "sidebar" ? openGroupKey === item.key : item.expanded;
  const academicModule = item.moduleSlug
    ? academicModules.find((entry) => entry.slug === item.moduleSlug)
    : undefined;
  const Icon = navigationIcons[item.iconKey ?? ""] ?? InformationCircleIcon;
  const content = (
    <>
      {academicModule ? (
        <ModuleLogo
          className="sidebar-module-icon"
          module={academicModule}
          variant="compact"
        />
      ) : (
        <Icon aria-hidden="true" className="dynamic-nav-glyph" />
      )}
      <span className="dynamic-nav-label">{item.label}</span>
    </>
  );
  if (item.children.length)
    return (
      <div
        className={`dynamic-nav-group ${open ? "expanded" : ""} ${item.active ? "active" : ""}`}
      >
        <div className="dynamic-nav-group-header">
          {item.href ? (
            <Link
              aria-label={item.label}
              data-tooltip={item.label}
              className="dynamic-nav-group-main"
              aria-current={
                item.active && item.href === "/seguridad" ? "page" : undefined
              }
              href={item.href}
            >
              {content}
            </Link>
          ) : (
            <button
              aria-label={item.label}
              data-tooltip={item.label}
              type="button"
              aria-expanded={open}
              aria-controls={`navigation-group-${item.key}`}
              onClick={() => onToggleGroup(item.key)}
            >
              {content}
            </button>
          )}
          <button
            className="dynamic-nav-group-toggle"
            aria-label={`${open ? "Ocultar" : "Mostrar"} ${item.label}`}
            data-tooltip={`${open ? "Ocultar" : "Mostrar"} ${item.label}`}
            type="button"
            aria-expanded={open}
            aria-controls={`navigation-group-${item.key}`}
            onClick={() => onToggleGroup(item.key)}
          >
            <span aria-hidden="true" className="dynamic-nav-chevron">
              ⌄
            </span>
          </button>
        </div>
        {open && (
          <div
            className="dynamic-nav-submenu"
            id={`navigation-group-${item.key}`}
            role="group"
            aria-label={item.label}
          >
            {item.children.map((child) => (
              <NavItem
                item={child}
                key={child.key}
                variant={variant}
                openGroupKey={openGroupKey}
                onToggleGroup={onToggleGroup}
              />
            ))}
          </div>
        )}
      </div>
    );
  if (!item.href) return null;
  return (
    <Link
      aria-label={item.label}
      data-tooltip={item.label}
      aria-current={item.active ? "page" : undefined}
      className={item.active ? "active" : ""}
      href={item.href}
    >
      {content}
    </Link>
  );
}

export function DynamicNavigation({
  items,
  variant,
  label,
}: {
  items: NavigationNode[];
  variant: "sidebar" | "topbar";
  label: string;
}) {
  const normalizedItems = variant === "sidebar" ? groupModules(items) : items;
  const activeGroup =
    normalizedItems.find((item) => item.active && item.children.length)?.key ??
    null;
  const [openGroupKey, setOpenGroupKey] = useState<string | null>(activeGroup);
  const onToggleGroup = (key: string) =>
    setOpenGroupKey((value) => (value === key ? null : key));
  return (
    <nav
      aria-label={label}
      className={`dynamic-navigation dynamic-navigation-${variant}`}
    >
      {normalizedItems.map((item) => (
        <NavItem
          item={item}
          key={item.key}
          variant={variant}
          openGroupKey={openGroupKey}
          onToggleGroup={onToggleGroup}
        />
      ))}
    </nav>
  );
}

function groupModules(items: NavigationNode[]): NavigationNode[] {
  const modules = items.filter(
    (item) => item.moduleSlug && !item.children.length,
  );
  if (modules.length < 2) return items;
  const remaining = items.filter(
    (item) => !item.moduleSlug || item.children.length > 0,
  );
  const modulesActive = modules.some((item) => item.active);
  const moduleGroup: NavigationNode = {
    id: -100,
    key: "modules",
    label: "Módulos",
    description: "Módulos académicos",
    href: null,
    iconKey: "book",
    moduleSlug: null,
    requiredPermission: null,
    sortOrder: modules[0].sortOrder,
    active: modulesActive,
    expanded: modulesActive,
    children: modules,
  };
  return [...remaining, moduleGroup].sort((a, b) => a.sortOrder - b.sortOrder);
}
