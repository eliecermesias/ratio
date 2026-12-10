"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { ChevronDoubleLeftIcon, ChevronDoubleRightIcon } from "@heroicons/react/24/outline";

type SidebarContextValue = {
  collapsed: boolean;
  mobileOpen: boolean;
  setCollapsed: (value: boolean) => void;
  setMobileOpen: (value: boolean) => void;
  menuButtonRef: RefObject<HTMLButtonElement | null>;
};

const SidebarContext = createContext<SidebarContextValue | null>(null);

function useSidebar() {
  const context = useContext(SidebarContext);
  if (!context) throw new Error("Los controles del sidebar deben estar dentro de ResponsiveSidebarFrame");
  return context;
}

export function ResponsiveSidebarFrame({ className = "", children }: { className?: string; children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem("ratio.sidebar.collapsed");
    if (saved === "true" || saved === "false") setCollapsed(saved === "true");
  }, []);

  useEffect(() => {
    window.localStorage.setItem("ratio.sidebar.collapsed", String(collapsed));
  }, [collapsed]);

  useEffect(() => {
    if (!mobileOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", closeOnEscape);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  return (
    <SidebarContext.Provider value={{ collapsed, mobileOpen, setCollapsed, setMobileOpen, menuButtonRef }}>
      <div className={`dashboard-shell-frame ${collapsed ? "sidebar-collapsed" : ""} ${mobileOpen ? "sidebar-mobile-open" : ""} ${className}`.trim()}>
        {children}
      </div>
    </SidebarContext.Provider>
  );
}

function MenuIcon() {
  return <svg aria-hidden="true" fill="none" height="20" viewBox="0 0 24 24" width="20"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeLinecap="round" strokeWidth="2" /></svg>;
}

export function DashboardSidebar({ children }: { children: ReactNode }) {
  const { collapsed, mobileOpen, setCollapsed, setMobileOpen } = useSidebar();
  return (
    <>
      <aside aria-label="Menú lateral" className={`dashboard-sidebar ${mobileOpen ? "mobile-open" : ""}`} id="dashboard-sidebar">
        <div className="dashboard-sidebar-controls">
          <button aria-expanded={!collapsed} aria-label={collapsed ? "Expandir barra lateral" : "Contraer barra lateral"} className="sidebar-collapse-button sidebar-collapse-handle" data-tooltip={collapsed ? "Expandir barra lateral" : "Contraer barra lateral"} onClick={() => setCollapsed(!collapsed)} title={collapsed ? "Expandir barra lateral" : "Contraer barra lateral"} type="button">
            {collapsed ? <ChevronDoubleRightIcon aria-hidden="true" /> : <ChevronDoubleLeftIcon aria-hidden="true" />}<span aria-hidden="true" className="sidebar-control-label">{collapsed ? "Expandir" : "Contraer"}</span>
          </button>
          <button aria-label="Cerrar menú" className="sidebar-mobile-close" onClick={() => setMobileOpen(false)} type="button">×</button>
        </div>
        {children}
      </aside>
      {mobileOpen && <button aria-label="Cerrar menú" className="sidebar-backdrop" onClick={() => setMobileOpen(false)} type="button" />}
    </>
  );
}

export function SidebarMenuButton() {
  const { mobileOpen, setMobileOpen, menuButtonRef } = useSidebar();
  return <button aria-controls="dashboard-sidebar" aria-expanded={mobileOpen} aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"} className="sidebar-mobile-menu-button" onClick={() => setMobileOpen(!mobileOpen)} ref={menuButtonRef} type="button"><MenuIcon /></button>;
}
