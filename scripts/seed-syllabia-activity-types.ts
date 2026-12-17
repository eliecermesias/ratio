import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.ts";
import { baseSyllabiaActivityTypes } from "../src/lib/syllabia/academic-configuration.ts";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL no está configurada");

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

try {
  const strategyCodes = new Set(baseSyllabiaActivityTypes.map((type) => type.baseCode));
  await prisma.syllabiaActivityType.updateMany({
    where: { isBase: true, institutionId: null, baseCode: { notIn: [...strategyCodes] } },
    data: { status: "INACTIVE" },
  });
  for (const type of baseSyllabiaActivityTypes) {
    const existing = await prisma.syllabiaActivityType.findFirst({
      where: { baseCode: type.baseCode, version: 1, institutionId: null },
    });

    if (existing) {
      await prisma.syllabiaActivityType.update({
        where: { id: existing.id },
        data: { code: type.code, label: type.label, category: type.category, description: type.description, mainCompetence: type.mainCompetence, status: "ACTIVE", isBase: true },
      });
    } else {
      await prisma.syllabiaActivityType.create({
        data: {
          baseCode: type.baseCode,
          code: type.code,
          label: type.label,
          category: type.category,
          description: type.description,
          mainCompetence: type.mainCompetence,
          version: 1,
          status: "ACTIVE",
          isBase: true,
        },
      });
    }
  }

  console.info(JSON.stringify({ seededBaseActivityTypes: baseSyllabiaActivityTypes.length }, null, 2));
} finally {
  await prisma.$disconnect();
}
