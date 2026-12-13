import { signOut } from "@/auth";
import Link from "next/link";
import type { ReactNode } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { DynamicNavigation } from "@/components/dynamic-navigation";
import { ModuleLogo } from "@/components/module-logo";
import { getTranslations } from "next-intl/server";
import { academicModules } from "@/lib/academic-modules";
import { configurationSections } from "@/lib/settings/navigation";
import type { ConfigurationSectionSlug } from "@/lib/settings/navigation";
import { getResolvedNavigation } from "@/lib/navigation/repository";
import { DashboardSidebar, ResponsiveSidebarFrame, SidebarMenuButton } from "@/app/dashboard/responsive-sidebar";

type IconName =
  | "home" | "book" | "document" | "calendar" | "sparkles"
  | "clipboard" | "chart" | "building" | "bell"
  | "plus" | "location" | "settings" | "reports" | "arrow" | "user" | "eye" | "shield";

const iconPaths: Record<IconName, string> = {
  home: "M3 11.5 12 4l9 7.5M5.5 10.5V20h13v-9.5M9 20v-6h6v6",
  book: "M4 5.5A3.5 3.5 0 0 1 7.5 2H11v18H7.5A3.5 3.5 0 0 0 4 23.5Zm16 0A3.5 3.5 0 0 0 16.5 2H13v18h3.5a3.5 3.5 0 0 1 3.5 3.5Z",
  document: "M6 2.5h8l4 4V21H6Zm8 0v4h4M9 11h6M9 15h6",
  calendar: "M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2Zm2-2v4m10-4v4M3 9h18M7 13h3m4 0h3m-10 4h3",
  sparkles: "m12 2 1.4 4.1L17.5 7.5l-4.1 1.4L12 13l-1.4-4.1-4.1-1.4 4.1-1.4Zm6 10 .8 2.2 2.2.8-2.2.8L18 18l-.8-2.2L15 15l2.2-.8ZM6 14l1.1 3 2.9 1.1-2.9 1L6 22l-1.1-2.9L2 18.1 4.9 17Z",
  clipboard: "M9 4h6m-7 0H5v18h14V4h-3m-8 0a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2H8Zm2 10 1.5 1.5L15 12",
  chart: "M4 21V10m5 11V4m6 17v-8m5 8V7",
  building: "M3 21h18M5 18V8l7-5 7 5v10M9 11h1m4 0h1m-6 4h1m4 0h1",
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 13h4",
  plus: "M12 5v14m-7-7h14",
  location: "M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Zm-8 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  settings: "M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm7.4-3.5 2-1.5-2-3.5-2.5 1a8 8 0 0 0-2-1.2L14.5 4h-5L9 6.8A8 8 0 0 0 7 8L4.5 7l-2 3.5 2 1.5a8 8 0 0 0 0 2l-2 1.5 2 3.5L7 18a8 8 0 0 0 2 1.2l.5 2.8h5l.5-2.8a8 8 0 0 0 2-1.2l2.5 1 2-3.5-2-1.5a8 8 0 0 0 0-2Z",
  reports: "M4 20h16M7 17v-5m5 5V5m5 12V9",
  arrow: "M5 12h14m-5-5 5 5-5 5",
  user: "M20 21a8 8 0 0 0-16 0m8-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
  eye: "M2.5 12s3.3-6 9.5-6 9.5 6 9.5 6-3.3 6-9.5 6-9.5-6-9.5-6Zm9.5 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  shield: "M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Zm-3-11 2 2 4-4",
};

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg aria-hidden="true" fill="none" height={size} viewBox="0 0 24 24" width={size}>
      <path d={iconPaths[name]} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

function Brand() {
  return (
    <div className="brand">
      <BrandLogo priority />
    </div>
  );
}

function MetricCard({ label, value, icon, tone }: { label: string; value: string; icon: IconName; tone: string }) {
  return (
    <article className="metric-card">
      <span className={`metric-icon tone-${tone}`}><Icon name={icon} /></span>
      <div><small>{label}</small><strong>{value}</strong></div>
    </article>
  );
}

const settingsNavigationKey: Record<ConfigurationSectionSlug, "profile" | "preferences" | "institutions" | "notifications" | "accessibility" | "security" | "ai" | "moodle"> = {
  perfil: "profile",
  preferencias: "preferences",
  instituciones: "institutions",
  notificaciones: "notifications",
  accesibilidad: "accessibility",
  "cuenta-seguridad": "security",
  "servicios-ia": "ai",
  "moodle-integraciones": "moodle",
};

const settingsIcon: Record<ConfigurationSectionSlug, IconName> = {
  perfil: "user",
  preferencias: "settings",
  instituciones: "building",
  notificaciones: "bell",
  accesibilidad: "eye",
  "cuenta-seguridad": "shield",
  "servicios-ia": "sparkles",
  "moodle-integraciones": "building",
};

export async function DashboardLayout({
  userName,
  children,
  activePath = "/dashboard",
  isAdmin = false,
  institutionalPermissions = [],
  breadcrumbLabel,
}: {
  userName: string;
  children: ReactNode;
  activePath?: string;
  isAdmin?: boolean;
  institutionalPermissions?: string[];
  breadcrumbLabel?: string;
}) {
  const navigation = await getTranslations("Navigation");
  const permissions = new Set(isAdmin ? ["*", ...institutionalPermissions] : institutionalPermissions);
  const globalNavigation = await getResolvedNavigation({ key: "global-sidebar", activePath, permissions, fallback: true });
  const initials = userName.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  const institutionsActive = activePath.startsWith("/configuracion/instituciones");
  const catalogActive = activePath.startsWith("/configuracion/instituciones/catalogo");
  const domainReviewActive = activePath.startsWith("/configuracion/instituciones/dominios");
  const facultyConfigurationActive = activePath === "/configuracion/facultades";
  const configurationActive = activePath.startsWith("/configuracion");
  const activeModule = academicModules.find(module => activePath === module.route || activePath === `/modulos/${module.slug}` || (module.slug === "curricia" && activePath === "/curricia"));
  const configurationSlug = configurationActive ? activePath.split("/")[2] as ConfigurationSectionSlug | undefined : undefined;
  const configurationSection = configurationSlug ? configurationSections.find(section => section.slug === configurationSlug) : undefined;
  const breadcrumbItems: Array<{ label: string; href?: string; icon: ReactNode }> = [
    { label: navigation("home"), href: "/dashboard", icon: <Icon name="home" size={16} /> },
  ];

  if (activeModule) {
    breadcrumbItems.push({ label: activeModule.name, icon: <ModuleLogo className="dashboard-breadcrumb-module-icon" module={activeModule} variant="icon" /> });
  } else if (configurationActive) {
    if (catalogActive) {
      breadcrumbItems.push({ label: navigation("settings"), href: "/configuracion", icon: <Icon name="settings" size={16} /> });
      breadcrumbItems.push({ label: navigation("catalogManagement"), href: "/configuracion/instituciones/catalogo", icon: <Icon name="building" size={16} /> });
      if (breadcrumbLabel) breadcrumbItems.push({ label: breadcrumbLabel, icon: <Icon name="document" size={16} /> });
    } else if (domainReviewActive) {
      breadcrumbItems.push({ label: navigation("settings"), href: "/configuracion", icon: <Icon name="settings" size={16} /> });
      breadcrumbItems.push({ label: navigation("catalogManagement"), href: "/configuracion/instituciones/catalogo", icon: <Icon name="building" size={16} /> });
      breadcrumbItems.push({ label: navigation("domainReview"), icon: <Icon name="shield" size={16} /> });
    } else if (facultyConfigurationActive) {
      breadcrumbItems.push({ label: navigation("settings"), href: "/configuracion", icon: <Icon name="settings" size={16} /> });
      breadcrumbItems.push({ label: breadcrumbLabel ?? "Facultades", icon: <Icon name="building" size={16} /> });
    } else if (configurationSection) {
      breadcrumbItems.push({ label: navigation("settings"), href: "/configuracion", icon: <Icon name="settings" size={16} /> });
      breadcrumbItems.push({ label: navigation(settingsNavigationKey[configurationSection.slug]), href: breadcrumbLabel ? `/configuracion/${configurationSection.slug}` : undefined, icon: <Icon name={settingsIcon[configurationSection.slug]} size={16} /> });
      if (breadcrumbLabel) breadcrumbItems.push({ label: breadcrumbLabel, icon: <Icon name="document" size={16} /> });
    } else {
      breadcrumbItems.push({ label: navigation("settings"), icon: <Icon name="settings" size={16} /> });
    }
  } else if (activePath.startsWith("/seguridad")) {
    breadcrumbItems.push({ label: "Seguridad", href: activePath === "/seguridad" ? undefined : "/seguridad", icon: <Icon name="shield" size={16} /> });
    if (breadcrumbLabel && activePath !== "/seguridad") breadcrumbItems.push({ label: breadcrumbLabel, icon: <Icon name="document" size={16} /> });
  } else if (institutionsActive) {
    if (breadcrumbLabel) breadcrumbItems.push({ label: navigation("institutions"), href: "/configuracion/instituciones", icon: <Icon name="building" size={16} /> });
    else breadcrumbItems.push({ label: navigation("institutions"), icon: <Icon name="building" size={16} /> });
    if (breadcrumbLabel) breadcrumbItems.push({ label: breadcrumbLabel, icon: <Icon name="document" size={16} /> });
  }
  const mobileContext = breadcrumbItems[breadcrumbItems.length - 1];
  const mobileBack = breadcrumbItems.length > 1 ? breadcrumbItems[breadcrumbItems.length - 2] : undefined;

  return (
    <ResponsiveSidebarFrame className={activeModule ? `module-theme-${activeModule.tone}` : ""} forceExpanded={activePath === "/syllabia"}>
      <a className="skip-link" href="#main-content">Saltar al contenido principal</a>
      <DashboardSidebar>
        <Brand />
        <DynamicNavigation items={globalNavigation.items} label="Navegación global de RATIO" variant="sidebar" />
        {globalNavigation.unavailable && <p className="navigation-unavailable" role="status">Navegación limitada temporalmente.</p>}
        <div className="sidebar-user"><span>{initials}</span><div><strong>{userName}</strong><small>{isAdmin ? "Superadministrador" : "Docente"}</small></div></div>
      </DashboardSidebar>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div className="dashboard-header-context">
            <SidebarMenuButton />
            <div className="mobile-brand"><Brand /></div>
            {breadcrumbItems.length > 1 ? <nav className="dashboard-breadcrumb" aria-label={navigation("breadcrumb")}><ol>{breadcrumbItems.map((item, index) => <li key={`${item.label}-${index}`} aria-current={index === breadcrumbItems.length - 1 ? "page" : undefined}>{item.href ? <Link href={item.href}>{item.icon}<span>{item.label}</span></Link> : <span className="dashboard-breadcrumb-current">{item.icon}<span>{item.label}</span></span>}</li>)}</ol></nav> : null}
            <div className="mobile-page-context" aria-label="Ubicación actual">
              {mobileBack?.href ? <Link href={mobileBack.href} aria-label={`Volver a ${mobileBack.label}`}>←</Link> : null}
              <span>{mobileContext.label}</span>
            </div>
          </div>
          <div className="header-actions">
            <Link className="context-switcher" href="/seleccionar-ies" aria-label="Cambiar institución activa">Cambiar IES</Link>
            <button aria-label="Notificaciones"><Icon name="bell" size={19} /></button>
            <span className="avatar">{initials}</span>
            <form action={async () => { "use server"; await signOut({ redirectTo: "/" }); }}>
              <button className="logout-button">Salir</button>
            </form>
          </div>
        </header>
        <div className="dashboard-content" id="main-content" tabIndex={-1}>{children}</div>
      </main>
    </ResponsiveSidebarFrame>
  );
}

export function Dashboard({
  userName,
  onboardingPending = false,
  isAdmin = false,
  academicInstitutions = [],
  activeInstitutionName = "",
  institutionalPermissions = [],
  curriciaAvailable = false,
}: {
  userName: string;
  onboardingPending?: boolean;
  isAdmin?: boolean;
  academicInstitutions?: { institutionName:string; sniesCode:string; programs:string[] }[];
  activeInstitutionName?: string;
  institutionalPermissions?: string[];
  curriciaAvailable?: boolean;
}) {
  return (
    <DashboardLayout userName={userName} isAdmin={isAdmin} institutionalPermissions={institutionalPermissions}>
      {onboardingPending && !curriciaAvailable ? (
        <section className="onboarding-dashboard-card">
          <p className="eyebrow">Primer paso</p>
          <h1>Completa tu perfil institucional</h1>
          <p>Selecciona las instituciones y programas en los que trabajas. El panel académico se habilitará después de guardar tus vínculos.</p>
          <Link className="button button-primary" href="/configuracion/instituciones">Elegir instituciones</Link>
          {isAdmin && <Link className="button button-secondary" href="/configuracion/instituciones/catalogo">Sincronizar catálogo MEN / CNA</Link>}
        </section>
      ) : (
        <>
          <section className="welcome-row">
            <div><p className="eyebrow">Panel docente</p><h1>Hola, {userName.split(" ")[0]}</h1><p>IES activa: <strong>{activeInstitutionName}</strong> <i /> {academicInstitutions.length} IES asociadas <i /> {academicInstitutions.reduce((total,institution)=>total+institution.programs.length,0)} programas académicos</p></div>
          </section>

          {(academicInstitutions.length > 0 || curriciaAvailable) && <section className="module-catalog" aria-labelledby="module-catalog-title">
            <div className="module-catalog-heading"><div><p className="eyebrow">Tu espacio académico</p><h2 id="module-catalog-title">Submódulos docentes</h2><p>Accede a tus herramientas usando el contexto de tus instituciones y programas asociados.</p></div></div>
            <div className="module-context-list">{academicInstitutions.map((institution,index)=><span key={`${institution.sniesCode}-${index}`}><strong>{institution.institutionName}</strong></span>)}</div>
            <div className="module-catalog-grid">{academicModules.filter(module => module.slug !== "curricia" || isAdmin || curriciaAvailable || institutionalPermissions.includes("curricular.read") || institutionalPermissions.includes("curricular.read_assigned")).map(module=>{const tooltipId=`dashboard-module-tooltip-${module.slug}`;return <Link className="module-catalog-card" href={module.route} key={module.slug} aria-describedby={tooltipId}><span className="dashboard-module-logo-wrap"><ModuleLogo className="dashboard-module-logo" module={module} /><span className="dashboard-module-tooltip" id={tooltipId} role="tooltip"><strong>{module.name}</strong>{module.friendlyMessage}</span></span><span><small>{module.description}</small></span><span className="module-catalog-arrow">→</span></Link>;})}</div>
          </section>}

          <section className="metrics-grid" aria-label="Resumen académico">
            <MetricCard icon="book" label="Cursos activos" tone="blue" value="6" />
            <MetricCard icon="calendar" label="Sesiones planeadas" tone="teal" value="42" />
            <MetricCard icon="chart" label="Cobertura curricular" tone="green" value="87%" />
            <MetricCard icon="clipboard" label="Logro RA" tone="orange" value="83%" />
          </section>

          <section className="quick-section">
            <div className="dashboard-section-title"><div><span className="eyebrow">Atajos</span><h2>Acciones rápidas</h2></div></div>
            <div className="quick-grid">
              <button className="quick-blue" type="button"><Icon name="plus" /> Crear sesión</button>
              <button className="quick-purple" type="button"><Icon name="sparkles" /> Generar material IA</button>
              <button className="quick-orange" type="button"><Icon name="clipboard" /> Registrar calificaciones</button>
              <button className="quick-teal" type="button"><Icon name="chart" /> Ver analítica</button>
            </div>
          </section>

          <section className="dashboard-columns">
            <article className="panel schedule-panel">
              <div className="panel-heading"><h2>Próximas clases</h2><a href="#">Ver agenda completa →</a></div>
              {[
                ["Miércoles, 8 de octubre", "08:00", "Bases de Datos", "SQL, JOIN y subconsultas", "Aula 302"],
                ["Jueves, 9 de octubre", "10:00", "Ingeniería de Software", "Patrones de diseño", "Aula 205"],
                ["Viernes, 10 de octubre", "14:00", "Inteligencia Artificial", "Evaluación del proyecto", "Aula virtual"],
              ].map(([day, time, subject, topic, room]) => (
                <div className="class-row" key={subject}><time>{time}</time><div><small>{day}</small><strong>{subject}</strong><span>{topic}</span></div><em><Icon name="location" size={13} /> {room}</em></div>
              ))}
            </article>

            <article className="panel courses-panel">
              <div className="panel-heading"><h2>Mis cursos</h2><a href="#">Ver todos →</a></div>
              {[
                ["Bases de Datos", "4º semestre | 32 estudiantes", "85%", "blue"],
                ["Ingeniería de Software", "6º semestre | 36 estudiantes", "90%", "green"],
                ["Arquitectura Empresarial", "8º semestre | 25 estudiantes", "78%", "orange"],
                ["Ética Profesional", "2º semestre | 40 estudiantes", "92%", "purple"],
              ].map(([name, detail, progress, tone]) => (
                <div className="course-row" key={name}><span className={`course-icon tone-${tone}`}><Icon name="book" size={17} /></span><div><strong>{name}</strong><small>{detail}</small></div><span className="progress"><small>{progress}</small><i><b style={{ width: progress }} /></i></span></div>
              ))}
            </article>
          </section>

          <section className="ai-banner">
            <ModuleLogo className="ai-banner-icon" module={academicModules.find(module => module.slug === "generaia")!} variant="compact" />
            <div><span className="eyebrow">RATIO GeneraIA</span><h2>La IA potencia tu labor docente</h2><p>Genera actividades, evaluaciones y recursos personalizados en segundos, con el contexto de tus cursos.</p></div>
            <button>Explorar GeneraIA <Icon name="arrow" size={17} /></button>
          </section>
        </>
      )}
    </DashboardLayout>
  );
}
