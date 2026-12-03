export const configurationSectionSlugs = [
  "perfil",
  "preferencias",
  "instituciones",
  "notificaciones",
  "accesibilidad",
  "cuenta-seguridad",
  "servicios-ia",
  "moodle-integraciones",
] as const;

export type ConfigurationSectionSlug =
  (typeof configurationSectionSlugs)[number];

export type ConfigurationSection = {
  slug: ConfigurationSectionSlug;
  title: string;
  description: string;
  availability: "available" | "planned";
};

export const configurationSections: readonly ConfigurationSection[] = [
  {
    slug: "perfil",
    title: "Perfil",
    description: "Administra la información personal que identifica tu cuenta en RATIO.",
    availability: "available",
  },
  {
    slug: "preferencias",
    title: "Preferencias e idioma",
    description: "Elige idioma, zona horaria y contexto institucional inicial.",
    availability: "available",
  },
  {
    slug: "instituciones",
    title: "Instituciones",
    description: "Consulta y administra las IES permitidas por tu modalidad de cuenta.",
    availability: "available",
  },
  {
    slug: "notificaciones",
    title: "Notificaciones",
    description: "Configura avisos académicos y canales opcionales.",
    availability: "available",
  },
  {
    slug: "accesibilidad",
    title: "Accesibilidad",
    description: "Ajusta contraste, movimiento y densidad de la interfaz.",
    availability: "available",
  },
  {
    slug: "cuenta-seguridad",
    title: "Cuenta y seguridad",
    description: "Administra acceso, sesiones, recuperación y privacidad.",
    availability: "available",
  },
  {
    slug: "servicios-ia",
    title: "Servicios de IA",
    description: "Conecta servicios personales y define predeterminado y respaldo.",
    availability: "available",
  },
  {
    slug: "moodle-integraciones",
    title: "Moodle e integraciones",
    description: "Consulta integraciones habilitadas para tu contexto institucional.",
    availability: "planned",
  },
] as const;

export function configurationSection(slug: string) {
  return configurationSections.find((section) => section.slug === slug);
}

export function configurationHref(slug: ConfigurationSectionSlug) {
  return slug === "instituciones" ? "/instituciones" : `/configuracion/${slug}` as const;
}
