"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDoubleLeftIcon, ChevronDoubleRightIcon, ClipboardDocumentListIcon, KeyIcon, ShieldCheckIcon, UserGroupIcon, UserIcon, UsersIcon, WrenchScrewdriverIcon } from "@heroicons/react/24/outline";

const items = [
  { href: "/seguridad", label: "Mi acceso", icon: ShieldCheckIcon, permission: null },
  { href: "/seguridad/usuarios", label: "Usuarios", icon: UsersIcon, permission: "security.users.read" },
  { href: "/seguridad/perfiles", label: "Perfiles", icon: UserGroupIcon, permission: "security.profiles.read" },
  { href: "/seguridad/responsabilidades", label: "Responsabilidades", icon: WrenchScrewdriverIcon, permission: "security.responsibilities.read" },
  { href: "/seguridad/permisos", label: "Permisos", icon: KeyIcon, permission: "security.responsibilities.read" },
  { href: "/seguridad/asignaciones", label: "Asignaciones", icon: UserIcon, permission: "security.profiles.read" },
  { href: "/seguridad/auditoria", label: "Auditoría", icon: ClipboardDocumentListIcon, permission: "security.audit.read" },
] as const;

export function SecuritySidebar({ activePath, permissions, platformOperator }: { activePath: string; permissions: string[]; platformOperator: boolean }) {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <aside className={`security-sidebar${collapsed ? " is-collapsed" : ""}`} aria-label="Navegación de Seguridad">
      <button className="security-sidebar-toggle" type="button" onClick={() => setCollapsed((current) => !current)} aria-label={collapsed ? "Expandir menú de Seguridad" : "Colapsar menú de Seguridad"} data-tooltip={collapsed ? "Expandir menú" : "Colapsar menú"}>{collapsed ? <ChevronDoubleRightIcon aria-hidden="true" /> : <ChevronDoubleLeftIcon aria-hidden="true" />}</button>
      <div className="security-sidebar-heading">
        <ShieldCheckIcon aria-hidden="true" />
        <div><span className="eyebrow">Gobierno</span><strong>Seguridad</strong></div>
      </div>
      <nav>
        {items.map(({ href, label, icon: Icon, permission }) => {
          const active = href === "/seguridad" ? activePath === href : activePath.startsWith(href);
          const available = !permission || platformOperator || permissions.includes(permission);
          return <Link href={href} key={href} className={`${active ? "active " : ""}${available ? "" : "is-readonly"}`} aria-current={active ? "page" : undefined} data-tooltip={available ? label : `${label} · Solo consulta`}><Icon aria-hidden="true" /><span>{label}{!available && <small>Solo consulta</small>}</span></Link>;
        })}
      </nav>
    </aside>
  );
}
