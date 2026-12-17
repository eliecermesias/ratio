import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.ts";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL no está configurada");
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

/** Clasifica solo lo que puede inferirse de forma segura; lo demás queda explícitamente como legado. */
const references = await prisma.curricularReference.findMany({ select: { id: true, type: true, frameworkCode: true, origin: true, status: true } });
let legacy = 0;
let framework = 0;
for (const reference of references) {
  if (reference.origin !== "PROGRAM" || reference.status !== "PUBLISHED") continue;
  if (reference.type === "FRAMEWORK_CRITERION" && reference.frameworkCode) {
    await prisma.curricularReference.update({ where: { id: reference.id }, data: { origin: "ACADEMIC_FRAMEWORK", immutable: true, status: "PUBLISHED" } });
    framework += 1;
  } else {
    await prisma.curricularReference.update({ where: { id: reference.id }, data: { origin: "LEGACY_UNCLASSIFIED", status: "LEGACY" } });
    legacy += 1;
  }
}
console.info(JSON.stringify({ classifiedFrameworkReferences: framework, markedLegacyUnclassified: legacy }, null, 2));
await prisma.$disconnect();
