import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client.ts";
import {
  AiProviderKind,
  MembershipOrigin,
  NavigationMenuScope,
  ResponsibilityCode,
  ResponsibilityScopeType,
  SecurityProfileType,
  UserInstitutionRole,
} from "../src/generated/prisma/enums.ts";
import { hashPassword } from "../src/lib/password-core.ts";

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
  [
    "catalog.requests.manage",
    "Revisar y resolver solicitudes de programas faltantes",
  ],
  ["security.access.read", "Consultar el acceso efectivo propio"],
  ["security.users.read", "Consultar usuarios dentro del alcance autorizado"],
  [
    "security.users.manage",
    "Administrar usuarios dentro del alcance autorizado",
  ],
  ["security.profiles.read", "Consultar perfiles de seguridad"],
  ["security.profiles.manage", "Administrar perfiles de seguridad"],
  ["security.responsibilities.read", "Consultar responsabilidades y permisos"],
  [
    "security.responsibilities.manage",
    "Administrar responsabilidades y sus permisos",
  ],
  [
    "responsibility.delegate",
    "Delegar perfiles y responsabilidades dentro del alcance",
  ],
  [
    "security.audit.read",
    "Consultar auditoría de seguridad dentro del alcance",
  ],
  ["curricular.read", "Consultar mallas y documentos curriculares"],
  [
    "curricular.read_assigned",
    "Consultar cursos mediante una asignación docente vigente",
  ],
  ["curricular.edit", "Editar mallas y cursos curriculares"],
  ["curricular.review", "Revisar mallas y documentos curriculares"],
  ["curricular.publish", "Publicar versiones de mallas y documentos"],
] as const;

const responsibilities = [
  {
    code: "DOCENTE",
    name: "Docente",
    description: "Consulta cursos asignados y sus recursos curriculares.",
    permissions: ["security.access.read", "curricular.read", "curricular.read_assigned"],
  },
  {
    code: "COORDINADOR_CURRICULAR",
    name: "Coordinador curricular",
    description:
      "Coordina la edición y revisión curricular dentro de un alcance institucional.",
    permissions: [
      "security.access.read",
      "security.users.read",
      "security.profiles.read",
      "security.responsibilities.read",
      "curricular.read",
      "curricular.edit",
      "curricular.review",
    ],
  },
  {
    code: "DIRECTOR_PROGRAMA",
    name: "Director de programa",
    description: "Gobierna la malla curricular de un programa asignado.",
    permissions: [
      "security.access.read",
      "security.users.read",
      "security.profiles.read",
      "security.responsibilities.read",
      "security.audit.read",
      "curricular.read",
      "curricular.edit",
      "curricular.review",
    ],
  },
  {
    code: "DECANO",
    name: "Decano",
    description: "Supervisa las capacidades curriculares de su facultad.",
    permissions: [
      "security.access.read",
      "security.users.read",
      "security.profiles.read",
      "security.responsibilities.read",
      "security.audit.read",
      "curricular.read",
      "curricular.edit",
      "curricular.review",
      "curricular.publish",
    ],
  },
  {
    code: "VICERRECTOR_ACADEMICO",
    name: "Vicerrector académico",
    description: "Supervisa la gestión académica institucional.",
    permissions: [
      "security.access.read",
      "security.users.read",
      "security.profiles.read",
      "security.responsibilities.read",
      "security.audit.read",
      "curricular.read",
      "curricular.edit",
      "curricular.review",
      "curricular.publish",
    ],
  },
  {
    code: "RECTOR",
    name: "Rector",
    description:
      "Supervisa la gestión institucional y sus decisiones académicas.",
    permissions: [
      "security.access.read",
      "security.users.read",
      "security.profiles.read",
      "security.responsibilities.read",
      "security.audit.read",
      "curricular.read",
      "curricular.review",
      "curricular.publish",
    ],
  },
  {
    code: "ADMINISTRADOR_CURRICULAR",
    name: "Administrador curricular",
    description: "Administra soporte curricular y delegaciones autorizadas.",
    permissions: [
      "security.access.read",
      "security.users.read",
      "security.profiles.read",
      "security.responsibilities.read",
      "responsibility.delegate",
      "curricular.read",
      "curricular.edit",
    ],
  },
] as const;

const moduleMenus = {
  curricia: [
    ["resumen", "Resumen", "Consulta el estado general del diseño curricular."],
    ["mapa", "Mapa curricular", "Organiza áreas, componentes y cursos."],
    [
      "competencias",
      "Competencias",
      "Administra competencias y perfil de egreso.",
    ],
    [
      "resultados",
      "Resultados de aprendizaje",
      "Relaciona los resultados esperados.",
    ],
  ],
  syllabia: [
    ["resumen", "Resumen", "Revisa el avance de programas analíticos."],
    ["plan", "Plan de curso", "Diseña objetivos, contenidos y metodología."],
    ["contenidos", "Contenidos", "Organiza unidades y temas."],
    ["bibliografia", "Bibliografía", "Gestiona fuentes y recursos."],
  ],
  planeaia: [
    ["agenda", "Agenda", "Visualiza la programación semanal."],
    ["sesiones", "Sesiones", "Planea actividades y tiempos."],
    ["recursos", "Recursos", "Prepara materiales para cada encuentro."],
    ["asistencia", "Asistencia", "Consulta la participación."],
  ],
  generaia: [
    ["generar", "Generar contenido", "Crea actividades y materiales."],
    ["materiales", "Mis materiales", "Organiza contenidos generados."],
    ["plantillas", "Plantillas", "Usa formatos pedagógicos."],
    ["historial", "Historial", "Recupera generaciones anteriores."],
  ],
  evalia: [
    ["calificaciones", "Calificaciones", "Registra el desempeño."],
    ["rubricas", "Rúbricas", "Diseña criterios transparentes."],
    ["evaluaciones", "Evaluaciones", "Organiza actividades evaluativas."],
    ["seguimiento", "Seguimiento", "Identifica avances y mejoras."],
  ],
  impactia: [
    ["panorama", "Panorama", "Explora indicadores principales."],
    ["indicadores", "Indicadores", "Configura métricas académicas."],
    ["resultados", "Resultados", "Analiza el logro de resultados."],
    ["reportes", "Reportes", "Prepara informes de calidad."],
  ],
  governia: [
    ["gobernanza", "Gobernanza", "Coordina decisiones y responsables."],
    ["aprobaciones", "Aprobaciones", "Gestiona flujos curriculares."],
    ["acreditacion", "Acreditación", "Organiza procesos y evidencias."],
    ["auditoria", "Auditoría", "Consulta trazabilidad y controles."],
  ],
  vitaeia: [
    ["trayectoria", "Trayectoria", "Consulta el perfil académico."],
    [
      "produccion",
      "Producción académica",
      "Organiza publicaciones y proyectos.",
    ],
    ["perfiles", "Perfiles externos", "Conecta ORCID, CVLAC y Scholar."],
    ["evidencias", "Evidencias", "Conserva soportes verificables."],
  ],
} as const;

const syllabiaActivityTypes = [
  ["LECTURE", "Clase magistral"],
  ["WORKSHOP", "Taller"],
  ["LABORATORY", "Laboratorio"],
  ["PROJECT", "Proyecto"],
  ["CASE_STUDY", "Estudio de caso"],
  ["DEBATE", "Debate"],
  ["PRACTICE", "Práctica"],
  ["SHORT_ASSESSMENT", "Evaluación corta"],
  ["MIDTERM_ASSESSMENT", "Evaluación parcial"],
  ["FINAL_EXAM", "Examen final"],
] as const;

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
      description:
        "Administración global y sincronización del catálogo oficial",
    },
    create: {
      code: "SUPERADMIN",
      name: "Superadministrador",
      description:
        "Administración global y sincronización del catálogo oficial",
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

  for (const [baseCode, label] of syllabiaActivityTypes) {
    const existing = await prisma.syllabiaActivityType.findFirst({ where: { baseCode, version: 1, institutionId: null } });
    if (existing) {
      await prisma.syllabiaActivityType.update({ where: { id: existing.id }, data: { label, status: "ACTIVE", isBase: true } });
    } else {
      await prisma.syllabiaActivityType.create({ data: { baseCode, code: baseCode, label, version: 1, status: "ACTIVE", isBase: true } });
    }
  }

  const permissionByCode = new Map(
    permissionRows.map((permission) => [permission.code, permission]),
  );
  for (const item of responsibilities) {
    const responsibility = await prisma.institutionalResponsibility.upsert({
      where: {
        code: ResponsibilityCode[item.code as keyof typeof ResponsibilityCode],
      },
      update: {
        name: item.name,
        description: item.description,
        permissions: [...item.permissions],
      },
      create: {
        code: ResponsibilityCode[item.code as keyof typeof ResponsibilityCode],
        name: item.name,
        description: item.description,
        permissions: [...item.permissions],
      },
    });
    for (const permissionCode of item.permissions) {
      const permission = permissionByCode.get(permissionCode);
      if (!permission) continue;
      await prisma.responsibilityPermission.upsert({
        where: {
          responsibilityId_permissionId: {
            responsibilityId: responsibility.id,
            permissionId: permission.id,
          },
        },
        update: {},
        create: {
          responsibilityId: responsibility.id,
          permissionId: permission.id,
        },
      });
    }
  }

  const platformProfile = await prisma.securityProfile.upsert({
    where: { code: "PLATFORM_SUPERADMIN" },
    update: {
      name: "Superadministrador de plataforma",
      type: SecurityProfileType.PLATFORM,
      status: "ACTIVE",
    },
    create: {
      code: "PLATFORM_SUPERADMIN",
      name: "Superadministrador de plataforma",
      description:
        "Perfil global separado de las responsabilidades institucionales.",
      type: SecurityProfileType.PLATFORM,
    },
  });
  void platformProfile;
  const institutionalProfile = await prisma.securityProfile.upsert({
    where: { code: "INSTITUTIONAL_CURRICULAR_ADMIN" },
    update: {
      name: "Administrador curricular institucional",
      type: SecurityProfileType.INSTITUTIONAL,
      status: "ACTIVE",
    },
    create: {
      code: "INSTITUTIONAL_CURRICULAR_ADMIN",
      name: "Administrador curricular institucional",
      description:
        "Perfil base para administrar capacidades curriculares dentro de una IES.",
      type: SecurityProfileType.INSTITUTIONAL,
    },
  });
  const adminResponsibility =
    await prisma.institutionalResponsibility.findUnique({
      where: { code: ResponsibilityCode.ADMINISTRADOR_CURRICULAR },
      select: { id: true },
    });
  if (adminResponsibility) {
    await prisma.profileResponsibility.upsert({
      where: {
        profileId_responsibilityId: {
          profileId: institutionalProfile.id,
          responsibilityId: adminResponsibility.id,
        },
      },
      update: {},
      create: {
        profileId: institutionalProfile.id,
        responsibilityId: adminResponsibility.id,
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
    {
      kind: "MICROSOFT_COPILOT",
      displayName: "Microsoft 365 Copilot (beta de pruebas)",
      supportedAuthMethods: ["OAUTH_DELEGATED"],
      capabilities: {
        implemented: true,
        previewOnly: true,
        requiresUserLicense: true,
        consentMayBeAdminBlocked: true,
      },
    },
    {
      kind: "GOOGLE_GEMINI",
      displayName: "Gemini API",
      supportedAuthMethods: ["API_KEY"],
      enabled: true,
      capabilities: {
        implemented: true,
        textGeneration: true,
        signInIsNotAuthorization: true,
      },
    },
    {
      kind: "OPENAI",
      displayName: "OpenAI API (ChatGPT no incluye API)",
      supportedAuthMethods: ["API_KEY"],
      enabled: true,
      capabilities: {
        implemented: true,
        textGeneration: true,
        webSubscriptionIsNotApi: true,
      },
    },
    {
      kind: "ANTHROPIC_CLAUDE",
      displayName: "Claude API",
      supportedAuthMethods: ["API_KEY"],
      enabled: true,
      capabilities: {
        implemented: true,
        textGeneration: true,
        webSubscriptionIsNotApi: true,
      },
    },
    {
      kind: "DEEPSEEK",
      displayName: "DeepSeek API",
      supportedAuthMethods: ["API_KEY"],
      enabled: true,
      capabilities: {
        implemented: true,
        textGeneration: true,
        webSubscriptionIsNotApi: true,
      },
    },
    {
      kind: "OLLAMA_LOCAL",
      displayName: "Ollama local (fallback de Ratio)",
      supportedAuthMethods: ["LOCAL"],
      enabled: true,
      capabilities: {
        implemented: true,
        textGeneration: true,
        managedByRatio: true,
        noSubscription: true,
      },
    },
    {
      kind: "RATIO_MANAGED",
      displayName: "RATIO Online experimental (MLVoca)",
      supportedAuthMethods: [],
      enabled: true,
      capabilities: {
        implemented: true,
        textGeneration: true,
        managedByRatio: true,
        serverCredentialOnly: true,
        freeTierCompatible: true,
        noAuthentication: true,
        nonCommercialDevelopmentOnly: true,
      },
    },
  ] as const;
  for (const provider of aiProviders) {
    await prisma.aiProviderDefinition.upsert({
      where: {
        kind: AiProviderKind[provider.kind as keyof typeof AiProviderKind],
      },
      update: {
        displayName: provider.displayName,
        supportedAuthMethods: [...provider.supportedAuthMethods],
        capabilities: provider.capabilities,
      },
      create: {
        ...provider,
        kind: AiProviderKind[provider.kind as keyof typeof AiProviderKind],
        enabled: "enabled" in provider ? provider.enabled : false,
        supportedAuthMethods: [...provider.supportedAuthMethods],
      },
    });
  }

  const sidebar = await prisma.navigationMenu.upsert({
    where: { key: "global-sidebar" },
    update: { scope: NavigationMenuScope.GLOBAL_SIDEBAR, moduleSlug: null },
    create: {
      key: "global-sidebar",
      scope: NavigationMenuScope.GLOBAL_SIDEBAR,
    },
  });
  const sidebarItems: Array<
    readonly [
      string,
      string,
      string | null,
      string,
      string | null,
      string | null,
      number,
    ]
  > = [
    ["home", "Inicio", "/dashboard", "home", null, null, 0],
    ...Object.keys(moduleMenus).map(
      (
        slug,
        index,
      ): readonly [string, string, string, string, string, null, number] => [
        `module-${slug}`,
        slug === "curricia"
          ? "CurricIA"
          : slug === "syllabia"
            ? "SyllabIA"
            : slug === "planeaia"
              ? "PlaneaIA"
              : slug === "generaia"
                ? "GeneraIA"
                : slug === "evalia"
                  ? "EvalIA"
                  : slug === "impactia"
                    ? "ImpactIA"
                    : slug === "governia"
                      ? "GovernIA"
                      : "VitaeIA",
        slug === "curricia" ? "/curricia" : slug === "syllabia" ? "/syllabia" : `/modulos/${slug}`,
        slug,
        slug,
        null,
        index + 1,
      ],
    ),
    ["settings", "Configuración", null, "settings", null, null, 20],
    ["security", "Seguridad", "/seguridad", "shield", null, null, 21],
  ];
  const sidebarRows = new Map<string, number>();
  for (const [
    key,
    label,
    href,
    iconKey,
    moduleSlug,
    requiredPermission,
    sortOrder,
  ] of sidebarItems) {
    const row = await prisma.navigationItem.upsert({
      where: { menuId_key: { menuId: sidebar.id, key } },
      update: {
        label,
        href,
        iconKey,
        moduleSlug,
        requiredPermission,
        sortOrder,
        parentId: null,
      },
      create: {
        menuId: sidebar.id,
        key,
        label,
        href,
        iconKey,
        moduleSlug,
        requiredPermission,
        sortOrder,
      },
    });
    sidebarRows.set(key, row.id);
  }
  const settingsChildren = [
    [
      "settings-institutions",
      "Instituciones",
      "/configuracion/instituciones",
      "building",
      null,
      0,
    ],
    ["settings-faculties", "Facultades", "/configuracion/facultades", "building", null, 1],
    [
      "settings-programs",
      "Programas y mallas",
      "/configuracion/programas",
      "book",
      null,
      2,
    ],
    [
      "settings-periods",
      "Periodos académicos",
      "/configuracion/periodos",
      "calendar",
      null,
      3,
    ],
    ["settings-catalog", "Gestión MEN / CNA", "/configuracion/instituciones/catalogo", "reports", "catalog.sync", 4],
    ["settings-profile", "Perfil", "/configuracion/perfil", "user", null, 5],
    ["settings-preferences", "Preferencias", "/configuracion/preferencias", "settings", null, 6],
    ["settings-notifications", "Notificaciones", "/configuracion/notificaciones", "bell", null, 7],
    ["settings-accessibility", "Accesibilidad", "/configuracion/accesibilidad", "eye", null, 8],
    ["settings-security", "Cuenta y seguridad", "/configuracion/cuenta-seguridad", "shield", null, 9],
    ["settings-ai", "Servicios de IA", "/configuracion/servicios-ia", "sparkles", null, 10],
    ["settings-moodle", "Moodle e integraciones", "/configuracion/moodle-integraciones", "building", null, 11],
  ] as const;
  for (const [
    key,
    label,
    href,
    iconKey,
    requiredPermission,
    sortOrder,
  ] of settingsChildren) {
    await prisma.navigationItem.upsert({
      where: { menuId_key: { menuId: sidebar.id, key } },
      update: {
        label,
        href,
        iconKey,
        requiredPermission,
        sortOrder,
        parentId: sidebarRows.get("settings"),
      },
      create: {
        menuId: sidebar.id,
        key,
        label,
        href,
        iconKey,
        requiredPermission,
        sortOrder,
        parentId: sidebarRows.get("settings"),
      },
    });
  }

  const securityChildren = [
    [
      "security-users",
      "Usuarios",
      "/seguridad/usuarios",
      "user",
      "security.users.read",
      0,
    ],
    [
      "security-profiles",
      "Perfiles",
      "/seguridad/perfiles",
      "user",
      "security.profiles.read",
      1,
    ],
    [
      "security-responsibilities",
      "Responsabilidades",
      "/seguridad/responsabilidades",
      "settings",
      "security.responsibilities.read",
      2,
    ],
    [
      "security-permissions",
      "Permisos",
      "/seguridad/permisos",
      "shield",
      "security.responsibilities.read",
      3,
    ],
    [
      "security-assignments",
      "Asignaciones",
      "/seguridad/asignaciones",
      "user",
      "security.profiles.read",
      4,
    ],
    [
      "security-audit",
      "Auditoría",
      "/seguridad/auditoria",
      "reports",
      "security.audit.read",
      5,
    ],
  ] as const;
  for (const [
    key,
    label,
    href,
    iconKey,
    requiredPermission,
    sortOrder,
  ] of securityChildren) {
    await prisma.navigationItem.upsert({
      where: { menuId_key: { menuId: sidebar.id, key } },
      update: {
        label,
        href,
        iconKey,
        requiredPermission,
        sortOrder,
        parentId: sidebarRows.get("security"),
      },
      create: {
        menuId: sidebar.id,
        key,
        label,
        href,
        iconKey,
        requiredPermission,
        sortOrder,
        parentId: sidebarRows.get("security"),
      },
    });
  }
  await prisma.navigationItem.updateMany({
    where: { menuId: sidebar.id, key: "security-access" },
    data: { enabled: false },
  });

  for (const [slug, tools] of Object.entries(moduleMenus)) {
    const menu = await prisma.navigationMenu.upsert({
      where: { key: `module-topbar:${slug}` },
      update: { scope: NavigationMenuScope.MODULE_TOPBAR, moduleSlug: slug },
      create: {
        key: `module-topbar:${slug}`,
        scope: NavigationMenuScope.MODULE_TOPBAR,
        moduleSlug: slug,
      },
    });
    for (const [key, label, description] of tools) {
      await prisma.navigationItem.upsert({
        where: { menuId_key: { menuId: menu.id, key } },
        update: {
          label,
          description,
          href: `/modulos/${slug}?tool=${key}`,
          iconKey: "document",
          moduleSlug: slug,
          sortOrder: tools.findIndex((item) => item[0] === key),
          parentId: null,
        },
        create: {
          menuId: menu.id,
          key,
          label,
          description,
          href: `/modulos/${slug}?tool=${key}`,
          iconKey: "document",
          moduleSlug: slug,
          sortOrder: tools.findIndex((item) => item[0] === key),
        },
      });
    }
  }

  const initialSuperadminEmail =
    process.env.INITIAL_SUPERADMIN_EMAIL?.trim().toLowerCase();

  if (initialSuperadminEmail) {
    const user = await prisma.user.findUnique({
      where: { email: initialSuperadminEmail },
      select: { id: true },
    });

    if (!user) {
      console.info(
        "La cuenta inicial de superadministración aún no existe; se omitió asignarle el rol.",
      );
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

  if (process.env.SEED_TEST_USERS === "true") {
    const operator = initialSuperadminEmail
      ? await prisma.user.findUnique({
          where: { email: initialSuperadminEmail },
          select: { id: true },
        })
      : null;
    if (!operator) {
      throw new Error(
        "SEED_TEST_USERS=true requiere INITIAL_SUPERADMIN_EMAIL con una cuenta existente.",
      );
    }

    const testUsers = [
      {
        email: "test.vicerrector.usbcali@usbcali.edu.co",
        name: "Vicerrector de prueba USB Cali",
        institutionId: 685,
        programId: 30137,
        profileCode: "TEST_USBCALI_VICERRECTOR",
        profileName: "Vicerrector USB Cali",
        responsibility: ResponsibilityCode.VICERRECTOR_ACADEMICO,
        scopeType: ResponsibilityScopeType.INSTITUTION,
        scopeId: null,
      },
      {
        email: "test.decano.usbcali@usbcali.edu.co",
        name: "Decano de prueba USB Cali",
        institutionId: 685,
        programId: 30137,
        profileCode: "TEST_USBCALI_DECANO",
        profileName: "Decano USB Cali",
        responsibility: ResponsibilityCode.DECANO,
        scopeType: ResponsibilityScopeType.INSTITUTION,
        scopeId: null,
      },
      {
        email: "test.director.usbcali@usbcali.edu.co",
        name: "Director de programa USB Cali",
        institutionId: 685,
        programId: 30137,
        profileCode: "TEST_USBCALI_DIRECTOR",
        profileName: "Director USB Cali",
        responsibility: ResponsibilityCode.DIRECTOR_PROGRAMA,
        scopeType: ResponsibilityScopeType.PROGRAM,
        scopeId: 30137,
      },
      {
        email: "test.docente1.usbcali@usbcali.edu.co",
        name: "Docente 1 USB Cali",
        institutionId: 685,
        programId: 30137,
        profileCode: "TEST_USBCALI_DOCENTE",
        profileName: "Docente USB Cali",
        responsibility: ResponsibilityCode.DOCENTE,
        scopeType: ResponsibilityScopeType.PROGRAM,
        scopeId: 30137,
      },
      {
        email: "test.docente2.usbcali@usbcali.edu.co",
        name: "Docente 2 USB Cali",
        institutionId: 685,
        programId: 30111,
        profileCode: "TEST_USBCALI_DOCENTE",
        profileName: "Docente USB Cali",
        responsibility: ResponsibilityCode.DOCENTE,
        scopeType: ResponsibilityScopeType.PROGRAM,
        scopeId: 30111,
      },
      {
        email: "test.vicerrector.usc@usc.edu.co",
        name: "Vicerrector de prueba USC",
        institutionId: 421,
        programId: 31971,
        profileCode: "TEST_USC_VICERRECTOR",
        profileName: "Vicerrector USC",
        responsibility: ResponsibilityCode.VICERRECTOR_ACADEMICO,
        scopeType: ResponsibilityScopeType.INSTITUTION,
        scopeId: null,
      },
      {
        email: "test.decano.usc@usc.edu.co",
        name: "Decano de prueba USC",
        institutionId: 421,
        programId: 31971,
        profileCode: "TEST_USC_DECANO",
        profileName: "Decano USC",
        responsibility: ResponsibilityCode.DECANO,
        scopeType: ResponsibilityScopeType.INSTITUTION,
        scopeId: null,
      },
      {
        email: "test.director.usc@usc.edu.co",
        name: "Director de programa USC",
        institutionId: 421,
        programId: 31971,
        profileCode: "TEST_USC_DIRECTOR",
        profileName: "Director USC",
        responsibility: ResponsibilityCode.DIRECTOR_PROGRAMA,
        scopeType: ResponsibilityScopeType.PROGRAM,
        scopeId: 31971,
      },
      {
        email: "test.docente1.usc@usc.edu.co",
        name: "Docente 1 USC",
        institutionId: 421,
        programId: 31971,
        profileCode: "TEST_USC_DOCENTE",
        profileName: "Docente USC",
        responsibility: ResponsibilityCode.DOCENTE,
        scopeType: ResponsibilityScopeType.PROGRAM,
        scopeId: 31971,
      },
      {
        email: "test.docente2.usc@usc.edu.co",
        name: "Docente 2 USC",
        institutionId: 421,
        programId: 32091,
        profileCode: "TEST_USC_DOCENTE",
        profileName: "Docente USC",
        responsibility: ResponsibilityCode.DOCENTE,
        scopeType: ResponsibilityScopeType.PROGRAM,
        scopeId: 32091,
      },
    ] as const;

    const canonicalProfileNames: Record<string, string> = {
      RECTOR: "Rector",
      VICERRECTOR_ACADEMICO: "Vicerrector",
      DECANO: "Decano",
      DIRECTOR_PROGRAMA: "Director de programa",
      DOCENTE: "Docente",
    };

    for (const item of testUsers) {
      const user = await prisma.user.upsert({
        where: { email: item.email },
        update: {
          name: item.name,
          passwordHash: hashPassword("12345678"),
          emailVerified: new Date(),
          federatedOnboardingCompletedAt: new Date(),
          deactivatedAt: null,
        },
        create: {
          email: item.email,
          name: item.name,
          passwordHash: hashPassword("12345678"),
          emailVerified: new Date(),
          federatedOnboardingCompletedAt: new Date(),
        },
      });
      const membership = await prisma.userInstitution.upsert({
        where: {
          userId_institutionId: {
            userId: user.id,
            institutionId: item.institutionId,
          },
        },
        update: {
          role: UserInstitutionRole.DOCENTE,
          origin: MembershipOrigin.FEDERATED_INSTITUTION,
          isActive: true,
          isArchived: false,
          endsAt: null,
        },
        create: {
          userId: user.id,
          institutionId: item.institutionId,
          role: UserInstitutionRole.DOCENTE,
          origin: MembershipOrigin.FEDERATED_INSTITUTION,
        },
      });
      await prisma.userProgram.upsert({
        where: {
          userInstitutionId_programId: {
            userInstitutionId: membership.id,
            programId: item.programId,
          },
        },
        update: {
          isActive: true,
          isArchived: false,
          disabledByInstitution: false,
          endsAt: null,
        },
        create: { userInstitutionId: membership.id, programId: item.programId },
      });
      const profile = await prisma.securityProfile.upsert({
        where: { code: item.responsibility },
        update: {
          name: canonicalProfileNames[item.responsibility],
          type: SecurityProfileType.INSTITUTIONAL,
          institutionId: null,
          status: "ACTIVE",
          createdById: operator.id,
        },
        create: {
          code: item.responsibility,
          name: canonicalProfileNames[item.responsibility],
          description: "Perfil global del catálogo de Seguridad.",
          type: SecurityProfileType.INSTITUTIONAL,
          institutionId: null,
          createdById: operator.id,
        },
      });
      const responsibility =
        await prisma.institutionalResponsibility.findUnique({
          where: { code: item.responsibility },
          select: { id: true },
        });
      if (!responsibility)
        throw new Error(`No existe la responsabilidad ${item.responsibility}`);
      await prisma.profileResponsibility.upsert({
        where: {
          profileId_responsibilityId: {
            profileId: profile.id,
            responsibilityId: responsibility.id,
          },
        },
        update: {},
        create: { profileId: profile.id, responsibilityId: responsibility.id },
      });
      await prisma.userSecurityProfileAssignment.updateMany({
        where: {
          userId: user.id,
          institutionId: item.institutionId,
          status: "ACTIVE",
          profileId: { not: profile.id },
        },
        data: { status: "REVOKED" },
      });
      const existingAssignment =
        await prisma.userSecurityProfileAssignment.findFirst({
          where: {
            userId: user.id,
            profileId: profile.id,
            institutionId: item.institutionId,
            scopeType: item.scopeType,
            scopeId: item.scopeId,
            status: "ACTIVE",
          },
        });
      if (!existingAssignment) {
        await prisma.userSecurityProfileAssignment.create({
          data: {
            userId: user.id,
            profileId: profile.id,
            institutionId: item.institutionId,
            scopeType: item.scopeType,
            scopeId: item.scopeId,
            assignedById: operator.id,
          },
        });
      }
    }
    console.info(
      `Se crearon o actualizaron ${testUsers.length} usuarios de prueba con perfiles contextuales.`,
    );
  }
}

try {
  await seed();
} finally {
  await prisma.$disconnect();
}
