"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AcademicCapIcon,
  BellAlertIcon,
  BuildingLibraryIcon,
  ChevronDownIcon,
  Cog6ToothIcon,
  CpuChipIcon,
  EyeIcon,
  PuzzlePieceIcon,
  ShieldCheckIcon,
  UserCircleIcon,
} from "@heroicons/react/24/outline";
import { configurationHref, type ConfigurationSection } from "@/lib/settings/navigation";

const sectionIcons = {
  perfil: UserCircleIcon,
  preferencias: AcademicCapIcon,
  instituciones: BuildingLibraryIcon,
  notificaciones: BellAlertIcon,
  accesibilidad: EyeIcon,
  "cuenta-seguridad": ShieldCheckIcon,
  "servicios-ia": CpuChipIcon,
  "moodle-integraciones": PuzzlePieceIcon,
} as const;

export function SidebarConfigurationMenu({
  activePath,
  isAdmin,
  sections,
}: {
  activePath: string;
  isAdmin: boolean;
  sections: readonly ConfigurationSection[];
}) {
  const routeUsesSettings = activePath.startsWith("/configuracion") || activePath.startsWith("/instituciones") || activePath.startsWith("/admin/instituciones");
  const [expanded, setExpanded] = useState(routeUsesSettings);

  useEffect(() => {
    if (routeUsesSettings) setExpanded(true);
  }, [routeUsesSettings]);

  return (
    <div className={`sidebar-config-group ${expanded ? "expanded" : ""}`}>
      <div className="sidebar-config-heading">
        <Link
          className={`sidebar-config-main ${activePath.startsWith("/configuracion") ? "active" : ""}`}
          href="/configuracion"
          aria-current={activePath === "/configuracion" ? "page" : undefined}
        >
          <Cog6ToothIcon aria-hidden="true" />
          <span>Configuración</span>
        </Link>
        <button
          className="sidebar-config-toggle"
          type="button"
          aria-label={expanded ? "Ocultar secciones de configuración" : "Mostrar secciones de configuración"}
          aria-expanded={expanded}
          onClick={() => setExpanded((current) => !current)}
        >
          <ChevronDownIcon aria-hidden="true" />
        </button>
      </div>
      {expanded ? (
        <div className="sidebar-submenu-links">
          {sections.map((section) => {
            const href = configurationHref(section.slug);
            const Icon = sectionIcons[section.slug];
            const active = activePath === href;
            return (
              <Link className={active ? "active" : ""} href={href} key={section.slug} aria-current={active ? "page" : undefined}>
                <Icon aria-hidden="true" />
                {section.title}
              </Link>
            );
          })}
          {isAdmin ? (
            <Link className={activePath.startsWith("/admin/instituciones") ? "active" : ""} href="/admin/instituciones" aria-current={activePath.startsWith("/admin/instituciones") ? "page" : undefined}>
              <Cog6ToothIcon aria-hidden="true" />
              Gestión MEN / CNA
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
