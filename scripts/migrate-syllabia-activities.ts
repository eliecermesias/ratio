import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.ts";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL no está configurada");
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
const labels: Array<[string, string]> = [["Clase magistral", "LECTURE"], ["Taller", "WORKSHOP"], ["Laboratorio", "LABORATORY"], ["Proyecto", "PROJECT"], ["Estudio de caso", "CASE_STUDY"], ["Debate", "DEBATE"], ["Práctica", "PRACTICE"], ["Evaluación corta", "SHORT_ASSESSMENT"], ["Evaluación parcial", "MIDTERM_ASSESSMENT"], ["Examen final", "FINAL_EXAM"]];
const definitions = await prisma.syllabiaCourseDefinition.findMany({ include: { activities: true, references: { select: { referenceId: true } } } });
let migrated = 0;
let preservedAsLegacy = 0;
for (const definition of definitions) {
  const content = definition.content && typeof definition.content === "object" && !Array.isArray(definition.content) ? definition.content as Record<string, unknown> : {};
  const activities = Array.isArray(content.activities) ? content.activities : [];
  for (const [index, item] of activities.entries()) {
    if (!item || typeof item !== "object" || Array.isArray(item)) { preservedAsLegacy += 1; continue; }
    const row = item as Record<string, unknown>;
    const rawType = String(row.type ?? row.activityType ?? row.activity ?? "").trim().toLocaleLowerCase("es");
    const matched = labels.find(([label]) => rawType === label.toLocaleLowerCase("es") || rawType.includes(label.toLocaleLowerCase("es")));
    if (!matched) { preservedAsLegacy += 1; continue; }
    const type = await prisma.syllabiaActivityType.findFirst({ where: { baseCode: matched[1], isBase: true, institutionId: null, status: "ACTIVE" }, orderBy: { version: "desc" } });
    if (!type) { preservedAsLegacy += 1; continue; }
    const existing = definition.activities.find((activity) => activity.position === index);
    if (existing) continue;
    const referenceIds = Array.isArray(row.referenceIds) ? row.referenceIds.map(Number).filter((id) => definition.references.some((reference) => reference.referenceId === id)) : [];
    await prisma.syllabiaActivity.create({ data: { definitionId: definition.id, activityTypeId: type.id, activityTypeVersion: type.version, name: String(row.name ?? row.title ?? matched[0]), description: typeof row.description === "string" ? row.description : null, modality: typeof row.modality === "string" ? row.modality : null, dedicationMinutes: Number.isFinite(Number(row.dedicationMinutes)) ? Number(row.dedicationMinutes) : null, position: index, references: { create: referenceIds.map((referenceId) => ({ referenceId, relationType: "RA" })) } } });
    migrated += 1;
  }
}
console.info(JSON.stringify({ migratedActivities: migrated, preservedLegacyActivities: preservedAsLegacy }, null, 2));
await prisma.$disconnect();
