import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client.ts";
import { AiProviderKind } from "../src/generated/prisma/enums.ts";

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
