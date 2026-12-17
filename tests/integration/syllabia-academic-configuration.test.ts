import "dotenv/config";
import assert from "node:assert/strict";
import test from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client.ts";
import { resolveInstitutionalContext } from "../../src/lib/institutional-authorization.ts";

const connectionString = process.env.DATABASE_URL;
const prisma = connectionString ? new PrismaClient({ adapter: new PrismaPg({ connectionString }) }) : undefined;
let databaseAvailable = false;
if (prisma) {
  try { await prisma.$queryRaw`SELECT 1`; databaseAvailable = true; } catch { await prisma.$disconnect(); }
}

test("un usuario asociado a dos IES solo puede resolver la IES activa", { skip: !databaseAvailable }, async (t) => {
  const db = prisma!;
  const suffix = Date.now();
  const user = await db.user.create({ data: { email: `syllabia-scope-${suffix}@example.test` } });
  const institutionA = await db.institution.create({ data: { sniesCode: `SA${suffix}`.slice(0, 20), officialName: "IES SyllabIA A", normalizedName: "ies syllabia a", campusType: "PRINCIPAL", sector: "PRIVADO", academicCharacter: "UNIVERSIDAD", legalNature: "Prueba", officialStatus: "ACTIVE", departmentName: "Bogotá D.C.", municipalityName: "Bogotá", sourceKind: "MANUAL_VERIFIED" } });
  const institutionB = await db.institution.create({ data: { sniesCode: `SB${suffix}`.slice(0, 20), officialName: "IES SyllabIA B", normalizedName: "ies syllabia b", campusType: "PRINCIPAL", sector: "PRIVADO", academicCharacter: "UNIVERSIDAD", legalNature: "Prueba", officialStatus: "ACTIVE", departmentName: "Antioquia", municipalityName: "Medellín", sourceKind: "MANUAL_VERIFIED" } });
  await db.userInstitution.createMany({ data: [{ userId: user.id, institutionId: institutionA.id }, { userId: user.id, institutionId: institutionB.id }] });
  await db.userActiveContext.create({ data: { userId: user.id, activeInstitutionId: institutionA.id } });
  t.after(async () => { await db.userActiveContext.deleteMany({ where: { userId: user.id } }); await db.userInstitution.deleteMany({ where: { userId: user.id } }); await db.institution.deleteMany({ where: { id: { in: [institutionA.id, institutionB.id] } } }); await db.user.delete({ where: { id: user.id } }); await db.$disconnect(); });
  assert.equal((await resolveInstitutionalContext(user.id, institutionA.id)).institutionId, institutionA.id);
  await assert.rejects(() => resolveInstitutionalContext(user.id, institutionB.id), /contexto institucional/);
});
