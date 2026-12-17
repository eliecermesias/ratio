import {
  AcademicCapIcon,
  CalendarDaysIcon,
  BellAlertIcon,
  BuildingLibraryIcon,
  CpuChipIcon,
  EyeIcon,
  PuzzlePieceIcon,
  ShieldCheckIcon,
  UserCircleIcon,
} from "@heroicons/react/24/outline";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import type { ComponentType, SVGProps } from "react";
import { auth } from "@/auth";
import { DashboardLayout } from "@/app/dashboard/dashboard";
import { isSuperadmin } from "@/lib/catalog/access";
import {
  configurationHref,
  configurationSections,
  type ConfigurationSectionSlug,
} from "@/lib/settings/navigation";

type SettingsIcon = ComponentType<SVGProps<SVGSVGElement>>;

const icons: Record<ConfigurationSectionSlug, SettingsIcon> = {
  perfil: UserCircleIcon,
  preferencias: AcademicCapIcon,
  instituciones: BuildingLibraryIcon,
  notificaciones: BellAlertIcon,
  accesibilidad: EyeIcon,
  "cuenta-seguridad": ShieldCheckIcon,
  "servicios-ia": CpuChipIcon,
  "moodle-integraciones": PuzzlePieceIcon,
};

export default async function ConfigurationPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth");
  const isAdmin = await isSuperadmin(Number(session.user.id));
  const navigation = await getTranslations("Navigation");
  const descriptions = await getTranslations("Descriptions");
  const configuration = await getTranslations("Configuration");
  const translationKey = { perfil: "profile", preferencias: "preferences", instituciones: "institutions", notificaciones: "notifications", accesibilidad: "accessibility", "cuenta-seguridad": "security", "servicios-ia": "ai", "moodle-integraciones": "moodle" } as const;

  return (
    <DashboardLayout
      userName={session.user.name ?? session.user.email ?? "Docente"}
      activePath="/configuracion"
      isAdmin={isAdmin}
    >
      <section className="settings-index">
        <header className="settings-index-heading">
          <p className="eyebrow">{configuration("eyebrow")}</p>
          <h1>{configuration("pageTitle")}</h1>
          <p>{configuration("pageDescription")}</p>
        </header>
        <div className="settings-index-grid">
          {configurationSections.map((section) => {
            const Icon = icons[section.slug];
            return (
              <Link
                className="settings-index-card"
                href={configurationHref(section.slug)}
                key={section.slug}
              >
                <span className="settings-index-icon"><Icon aria-hidden="true" /></span>
                <span className="settings-index-copy">
                  <strong>{navigation(translationKey[section.slug])}</strong>
                  <span>{descriptions(translationKey[section.slug])}</span>
                  {section.availability === "planned" && <small>{configuration("availableSoon")}</small>}
                </span>
                <span className="settings-index-arrow" aria-hidden="true">→</span>
              </Link>
            );
          })}
          <Link className="settings-index-card" href="/configuracion/programas">
            <span className="settings-index-icon"><AcademicCapIcon aria-hidden="true" /></span>
            <span className="settings-index-copy"><strong>Programas y mallas</strong><span>Define la cantidad de semestres y la nomenclatura curricular de cada programa.</span></span>
            <span className="settings-index-arrow" aria-hidden="true">→</span>
          </Link>
          <Link className="settings-index-card" href="/configuracion/periodos">
            <span className="settings-index-icon"><CalendarDaysIcon aria-hidden="true" /></span>
            <span className="settings-index-copy"><strong>Periodos académicos</strong><span>Administra ciclos como 2026A, 2026B y 2027A por institución.</span></span>
            <span className="settings-index-arrow" aria-hidden="true">→</span>
          </Link>
          <Link className="settings-index-card" href="/configuracion/academica">
            <span className="settings-index-icon"><AcademicCapIcon aria-hidden="true" /></span>
            <span className="settings-index-copy"><strong>Configuración académica</strong><span>Consulta PEO, OA, competencias, RA y marcos externos versionados.</span></span>
            <span className="settings-index-arrow" aria-hidden="true">→</span>
          </Link>
        </div>
      </section>
    </DashboardLayout>
  );
}
