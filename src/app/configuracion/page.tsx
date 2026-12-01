import Link from "next/link";
import { redirect } from "next/navigation";
import type { ComponentType, SVGProps } from "react";
import { AcademicCapIcon, BellAlertIcon, EyeIcon, ShieldCheckIcon, UserCircleIcon } from "@heroicons/react/24/outline";
import { auth } from "@/auth";
import { DashboardLayout } from "@/app/dashboard/dashboard";
import { isSuperadmin } from "@/lib/catalog/access";

type SettingsIcon = ComponentType<SVGProps<SVGSVGElement>>;

const settingsSections: { id: string; title: string; description: string; icon: SettingsIcon }[] = [
  { id: "perfil-docente", title: "Perfil Docente", description: "Administra la información profesional que identifica tu perfil en RATIO.", icon: UserCircleIcon },
  { id: "preferencias", title: "Preferencias", description: "Define tu contexto inicial y tus preferencias de trabajo en la plataforma.", icon: AcademicCapIcon },
  { id: "notificaciones", title: "Notificaciones", description: "Elige cómo recibir avisos sobre solicitudes, cambios y novedades académicas.", icon: BellAlertIcon },
  { id: "accesibilidad", title: "Accesibilidad", description: "Consulta las opciones para adaptar la lectura y navegación a tus necesidades.", icon: EyeIcon },
  { id: "cuenta", title: "Cuenta", description: "Revisa las opciones de acceso, seguridad y métodos de inicio de sesión.", icon: ShieldCheckIcon },
];

export default async function ConfigurationPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth");

  const isAdmin = await isSuperadmin(session.user.id);

  return (
    <DashboardLayout userName={session.user.name ?? session.user.email ?? "Docente"} activePath="/configuracion" isAdmin={isAdmin}>
      <section className="settings-index">
        <header className="settings-index-heading">
          <p className="eyebrow">Tu espacio</p>
          <h1>Configuración</h1>
          <p>Encuentra aquí las opciones para administrar tu perfil y personalizar tu experiencia en RATIO.</p>
        </header>
        <div className="settings-index-grid">
          {settingsSections.map(({ id, title, description, icon: Icon }) => (
            <a className="settings-index-card" href={`#${id}`} id={id} key={id}>
              <span className="settings-index-icon"><Icon aria-hidden="true" /></span>
              <span className="settings-index-copy"><strong>{title}</strong><span>{description}</span></span>
              <span className="settings-index-arrow" aria-hidden="true">→</span>
            </a>
          ))}
        </div>
        <p className="settings-index-note">Estas secciones organizan las opciones de RATIO. Las opciones específicas de cada perfil se habilitarán progresivamente.</p>
        <Link className="settings-institutions-link" href="/instituciones">Administrar mis instituciones <span aria-hidden="true">→</span></Link>
      </section>
    </DashboardLayout>
  );
}
