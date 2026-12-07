import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client.ts";
import { AiProviderKind, NavigationMenuScope } from "../src/generated/prisma/enums.ts";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL no está configurada");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const permissions = [
  ["catalog.sync", "Ejecutar y revisar sincronizaciones del catálogo oficial"],
  ["institutions.manage", "Administrar excepciones y disponibilidad de IES"],
  ["programs.manage", "Administrar excepciones verificadas de programas"],
  ["catalog.requests.manage", "Revisar y resolver solicitudes de programas faltantes"],
] as const;

const moduleMenus = {
  curricia: [["resumen", "Resumen", "Consulta el estado general del diseño curricular."], ["mapa", "Mapa curricular", "Organiza áreas, componentes y cursos."], ["competencias", "Competencias", "Administra competencias y perfil de egreso."], ["resultados", "Resultados de aprendizaje", "Relaciona los resultados esperados."]],
  syllabia: [["resumen", "Resumen", "Revisa el avance de programas analíticos."], ["plan", "Plan de curso", "Diseña objetivos, contenidos y metodología."], ["contenidos", "Contenidos", "Organiza unidades y temas."], ["bibliografia", "Bibliografía", "Gestiona fuentes y recursos."]],
  planeaia: [["agenda", "Agenda", "Visualiza la programación semanal."], ["sesiones", "Sesiones", "Planea actividades y tiempos."], ["recursos", "Recursos", "Prepara materiales para cada encuentro."], ["asistencia", "Asistencia", "Consulta la participación."]],
  generaia: [["generar", "Generar contenido", "Crea actividades y materiales."], ["materiales", "Mis materiales", "Organiza contenidos generados."], ["plantillas", "Plantillas", "Usa formatos pedagógicos."], ["historial", "Historial", "Recupera generaciones anteriores."]],
  evalia: [["calificaciones", "Calificaciones", "Registra el desempeño."], ["rubricas", "Rúbricas", "Diseña criterios transparentes."], ["evaluaciones", "Evaluaciones", "Organiza actividades evaluativas."], ["seguimiento", "Seguimiento", "Identifica avances y mejoras."]],
  impactia: [["panorama", "Panorama", "Explora indicadores principales."], ["indicadores", "Indicadores", "Configura métricas académicas."], ["resultados", "Resultados", "Analiza el logro de resultados."], ["reportes", "Reportes", "Prepara informes de calidad."]],
  governia: [["gobernanza", "Gobernanza", "Coordina decisiones y responsables."], ["aprobaciones", "Aprobaciones", "Gestiona flujos curriculares."], ["acreditacion", "Acreditación", "Organiza procesos y evidencias."], ["auditoria", "Auditoría", "Consulta trazabilidad y controles."]],
  vitaeia: [["trayectoria", "Trayectoria", "Consulta el perfil académico."], ["produccion", "Producción académica", "Organiza publicaciones y proyectos."], ["perfiles", "Perfiles externos", "Conecta ORCID, CVLAC y Scholar."], ["evidencias", "Evidencias", "Conserva soportes verificables."]],
} as const;

async function seed() {
  const permissionRows = [];

  for (const [code, description] of permissions) {
    permissionRows.push(
      await prisma.permission.upsert({
        where: { code },
        update: { description },
        create: { code, description },
      }),
    );
  }

  const superadmin = await prisma.globalRole.upsert({
    where: { code: "SUPERADMIN" },
    update: {
      name: "Superadministrador",
      description: "Administración global y sincronización del catálogo oficial",
    },
    create: {
      code: "SUPERADMIN",
      name: "Superadministrador",
      description: "Administración global y sincronización del catálogo oficial",
    },
  });

  for (const permission of permissionRows) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: superadmin.id,
          permissionId: permission.id,
        },
      },
      update: {},
      create: {
        roleId: superadmin.id,
        permissionId: permission.id,
      },
    });
  }

  await prisma.catalogSyncSchedule.upsert({
    where: { id: 1 },
    update: {},
    create: {
      januaryDay: 2,
      julyDay: 2,
      timezone: "America/Bogota",
      enabled: true,
    },
  });

  const aiProviders = [
    { kind: "MICROSOFT_COPILOT", displayName: "Microsoft 365 Copilot (beta de pruebas)", supportedAuthMethods: ["OAUTH_DELEGATED"], capabilities: { implemented: true, previewOnly: true, requiresUserLicense: true, consentMayBeAdminBlocked: true } },
    { kind: "GOOGLE_GEMINI", displayName: "Gemini API", supportedAuthMethods: ["API_KEY"], enabled: true, capabilities: { implemented: true, textGeneration: true, signInIsNotAuthorization: true } },
    { kind: "OPENAI", displayName: "OpenAI API (ChatGPT no incluye API)", supportedAuthMethods: ["API_KEY"], enabled: true, capabilities: { implemented: true, textGeneration: true, webSubscriptionIsNotApi: true } },
    { kind: "ANTHROPIC_CLAUDE", displayName: "Claude API", supportedAuthMethods: ["API_KEY"], enabled: true, capabilities: { implemented: true, textGeneration: true, webSubscriptionIsNotApi: true } },
    { kind: "DEEPSEEK", displayName: "DeepSeek API", supportedAuthMethods: ["API_KEY"], enabled: true, capabilities: { implemented: true, textGeneration: true, webSubscriptionIsNotApi: true } },
    { kind: "RATIO_MANAGED", displayName: "RATIO Managed (futuro)", supportedAuthMethods: [], capabilities: { implemented: false, reserved: true } },
  ] as const;
  for (const provider of aiProviders) {
    await prisma.aiProviderDefinition.upsert({
      where: { kind: AiProviderKind[provider.kind as keyof typeof AiProviderKind] },
      update: { displayName: provider.displayName, supportedAuthMethods: [...provider.supportedAuthMethods], capabilities: provider.capabilities },
      create: { ...provider, kind: AiProviderKind[provider.kind as keyof typeof AiProviderKind], enabled: "enabled" in provider ? provider.enabled : false, supportedAuthMethods: [...provider.supportedAuthMethods] },
    });
  }

  const sidebar = await prisma.navigationMenu.upsert({
    where: { key: "global-sidebar" },
    update: { scope: NavigationMenuScope.GLOBAL_SIDEBAR, moduleSlug: null },
    create: { key: "global-sidebar", scope: NavigationMenuScope.GLOBAL_SIDEBAR },
  });
  const sidebarItems: Array<readonly [string, string, string | null, string, string | null, string | null, number]> = [
    ["home", "Inicio", "/dashboard", "home", null, null, 0],
    ...Object.keys(moduleMenus).map((slug, index): readonly [string, string, string, string, string, null, number] => [`module-${slug}`, slug === "curricia" ? "CurricIA" : slug === "syllabia" ? "SyllabIA" : slug === "planeaia" ? "PlaneaIA" : slug === "generaia" ? "GeneraIA" : slug === "evalia" ? "EvalIA" : slug === "impactia" ? "ImpactIA" : slug === "governia" ? "GovernIA" : "VitaeIA", slug === "curricia" ? "/curricia" : `/modulos/${slug}`, slug, slug, null, index + 1]),
    ["settings", "Configuración", null, "settings", null, null, 20],
  ];
  const sidebarRows = new Map<string, number>();
  for (const [key, label, href, iconKey, moduleSlug, requiredPermission, sortOrder] of sidebarItems) {
    const row = await prisma.navigationItem.upsert({ where: { menuId_key: { menuId: sidebar.id, key } }, update: { label, href, iconKey, moduleSlug, requiredPermission, sortOrder, parentId: null }, create: { menuId: sidebar.id, key, label, href, iconKey, moduleSlug, requiredPermission, sortOrder } });
    sidebarRows.set(key, row.id);
  }
  const settingsChildren = [
    ["settings-profile", "Perfil", "/configuracion/perfil", "user", null, 0],
    ["settings-preferences", "Preferencias", "/configuracion/preferencias", "settings", null, 1],
    ["settings-institutions", "Instituciones", "/configuracion/instituciones", "building", null, 2],
    ["settings-notifications", "Notificaciones", "/configuracion/notificaciones", "bell", null, 3],
    ["settings-accessibility", "Accesibilidad", "/configuracion/accesibilidad", "eye", null, 4],
    ["settings-security", "Cuenta y seguridad", "/configuracion/cuenta-seguridad", "shield", null, 5],
    ["settings-ai", "Servicios de IA", "/configuracion/servicios-ia", "sparkles", null, 6],
    ["settings-moodle", "Moodle e integraciones", "/configuracion/moodle-integraciones", "building", null, 7],
    ["settings-catalog", "Gestión MEN / CNA", "/configuracion/instituciones/catalogo", "reports", "catalog.sync", 8],
    ["settings-programs", "Programas y mallas", "/configuracion/programas", "book", null, 9],
    ["settings-periods", "Periodos académicos", "/configuracion/periodos", "calendar", null, 10],
  ] as const;
  for (const [key, label, href, iconKey, requiredPermission, sortOrder] of settingsChildren) {
    await prisma.navigationItem.upsert({ where: { menuId_key: { menuId: sidebar.id, key } }, update: { label, href, iconKey, requiredPermission, sortOrder, parentId: sidebarRows.get("settings") }, create: { menuId: sidebar.id, key, label, href, iconKey, requiredPermission, sortOrder, parentId: sidebarRows.get("settings") } });
  }

  for (const [slug, tools] of Object.entries(moduleMenus)) {
    const menu = await prisma.navigationMenu.upsert({ where: { key: `module-topbar:${slug}` }, update: { scope: NavigationMenuScope.MODULE_TOPBAR, moduleSlug: slug }, create: { key: `module-topbar:${slug}`, scope: NavigationMenuScope.MODULE_TOPBAR, moduleSlug: slug } });
    for (const [key, label, description] of tools) {
      await prisma.navigationItem.upsert({ where: { menuId_key: { menuId: menu.id, key } }, update: { label, description, href: `/modulos/${slug}?tool=${key}`, iconKey: "document", moduleSlug: slug, sortOrder: tools.findIndex(item => item[0] === key), parentId: null }, create: { menuId: menu.id, key, label, description, href: `/modulos/${slug}?tool=${key}`, iconKey: "document", moduleSlug: slug, sortOrder: tools.findIndex(item => item[0] === key) } });
    }
  }

  const initialSuperadminEmail = process.env.INITIAL_SUPERADMIN_EMAIL
    ?.trim()
    .toLowerCase();

  if (initialSuperadminEmail) {
    const user = await prisma.user.findUnique({
      where: { email: initialSuperadminEmail },
      select: { id: true },
    });

    if (!user) {
      console.info("La cuenta inicial de superadministración aún no existe; se omitió asignarle el rol.");
    } else {
      await prisma.userGlobalRole.upsert({
        where: {
          userId_roleId: {
            userId: user.id,
            roleId: superadmin.id,
          },
        },
        update: {},
        create: {
          userId: user.id,
          roleId: superadmin.id,
        },
      });
    }
  }
}

try {
  await seed();
} finally {
  await prisma.$disconnect();
}
