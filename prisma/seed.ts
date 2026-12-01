import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client.ts";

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
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      januaryDay: 2,
      julyDay: 2,
      timezone: "America/Bogota",
      enabled: true,
    },
  });

  const initialSuperadminEmail = process.env.INITIAL_SUPERADMIN_EMAIL
    ?.trim()
    .toLowerCase();

  if (initialSuperadminEmail) {
    const user = await prisma.user.findUnique({
      where: { email: initialSuperadminEmail },
      select: { id: true },
    });

    if (!user) {
      throw new Error(
        `No existe un usuario con INITIAL_SUPERADMIN_EMAIL=${initialSuperadminEmail}`,
      );
    }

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

try {
  await seed();
} finally {
  await prisma.$disconnect();
}
