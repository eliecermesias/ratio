import "dotenv/config";
import assert from "node:assert/strict";
import test from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client.ts";

const connectionString = process.env.DATABASE_URL;
const prisma = connectionString ? new PrismaClient({ adapter: new PrismaPg({ connectionString }) }) : undefined;

test("CurricIA aísla mallas por IES/programa y conserva documentos por período", { skip: !prisma }, async (t) => {
  const db = prisma!;
  const suffix = Date.now();
  const alice = await db.user.create({ data: { email: `curricia-${suffix}@example.test` } });
  const outsider = await db.user.create({ data: { email: `curricia-outsider-${suffix}@example.test` } });
  const institutionA = await db.institution.create({ data: { sniesCode: `CA${suffix}`.slice(0, 20), officialName: "IES CurricIA A", normalizedName: "ies curricia a", campusType: "PRINCIPAL", sector: "PRIVADO", academicCharacter: "UNIVERSIDAD", legalNature: "Prueba", officialStatus: "ACTIVE", departmentName: "Bogotá D.C.", municipalityName: "Bogotá", sourceKind: "MANUAL_VERIFIED" } });
  const institutionB = await db.institution.create({ data: { sniesCode: `CB${suffix}`.slice(0, 20), officialName: "IES CurricIA B", normalizedName: "ies curricia b", campusType: "PRINCIPAL", sector: "PRIVADO", academicCharacter: "UNIVERSIDAD", legalNature: "Prueba", officialStatus: "ACTIVE", departmentName: "Antioquia", municipalityName: "Medellín", sourceKind: "MANUAL_VERIFIED" } });
  const programA = await db.academicProgramCatalogEntry.create({ data: { institutionId: institutionA.id, sniesCode: `PA${suffix}`.slice(0, 12), officialName: "Ingeniería de Sistemas A", normalizedName: "ingenieria de sistemas a", officialStatus: "ACTIVE", academicLevel: "PREGRADO", educationLevel: "UNIVERSITARIO", modality: "PRESENCIAL", sourceKind: "MANUAL_VERIFIED" } });
  const programB = await db.academicProgramCatalogEntry.create({ data: { institutionId: institutionB.id, sniesCode: `PB${suffix}`.slice(0, 12), officialName: "Ingeniería de Sistemas B", normalizedName: "ingenieria de sistemas b", officialStatus: "ACTIVE", academicLevel: "PREGRADO", educationLevel: "UNIVERSITARIO", modality: "VIRTUAL", sourceKind: "MANUAL_VERIFIED" } });
  const membershipA = await db.userInstitution.create({ data: { userId: alice.id, institutionId: institutionA.id } });
  await db.userProgram.create({ data: { userInstitutionId: membershipA.id, programId: programA.id } });
  await db.userInstitution.create({ data: { userId: outsider.id, institutionId: institutionB.id } });
  await db.programCurricularConfiguration.create({ data: { programId: programA.id, institutionId: institutionA.id, periodCount: 5, periodLabel: "Semestre", documentLabel: "Programa analítico" } });
  const map = await db.curriculumMap.create({ data: { institutionId: institutionA.id, programId: programA.id, createdById: alice.id, terms: { create: Array.from({ length: 5 }, (_, index) => ({ number: index + 1, label: `Semestre ${index + 1}` })) } }, include: { terms: true } });
  const course = await db.academicCourseCatalog.create({ data: { institutionId: institutionA.id, code: `CUR-${suffix}`, name: "Fundamentos de programación", credits: 3 } });
  const mapCourse = await db.curriculumMapCourse.create({ data: { mapId: map.id, termId: map.terms[0]!.id, courseId: course.id } });
  const document = await db.courseCurricularDocument.create({ data: { institutionId: institutionA.id, programId: programA.id, mapId: map.id, courseId: course.id, academicPeriod: "2027-1", label: "Programa analítico", status: "CURRENT", createdById: alice.id } });
  const reference = await db.curricularReference.create({ data: { institutionId: institutionA.id, programId: programA.id, type: "RA", code: "RA-01", title: "Resuelve problemas algorítmicos" } });
  await db.courseDocumentReference.create({ data: { documentId: document.id, referenceId: reference.id } });
  const historical = await db.courseCurricularDocument.create({ data: { institutionId: institutionA.id, programId: programA.id, mapId: map.id, courseId: course.id, academicPeriod: "2026-2", label: "Programa analítico", status: "ARCHIVED", createdById: alice.id } });
  t.after(async () => { await db.courseDocumentReference.deleteMany({ where: { documentId: { in: [document.id, historical.id] } } }); await db.curricularReference.delete({ where: { id: reference.id } }); await db.courseCurricularDocument.deleteMany({ where: { id: { in: [document.id, historical.id] } } }); await db.curriculumMapCourse.delete({ where: { id: mapCourse.id } }); await db.academicCourseCatalog.delete({ where: { id: course.id } }); await db.curriculumMapTerm.deleteMany({ where: { mapId: map.id } }); await db.curriculumMap.delete({ where: { id: map.id } }); await db.programCurricularConfiguration.delete({ where: { programId: programA.id } }); await db.userProgram.deleteMany({ where: { userInstitutionId: membershipA.id } }); await db.userInstitution.deleteMany({ where: { userId: { in: [alice.id, outsider.id] } } }); await db.academicProgramCatalogEntry.deleteMany({ where: { id: { in: [programA.id, programB.id] } } }); await db.user.deleteMany({ where: { id: { in: [alice.id, outsider.id] } } }); await db.institution.deleteMany({ where: { id: { in: [institutionA.id, institutionB.id] } } }); await db.$disconnect(); });
  assert.equal(await db.curriculumMap.count({ where: { institutionId: institutionA.id, programId: programA.id } }), 1);
  assert.equal(await db.curriculumMap.count({ where: { institutionId: institutionB.id, programId: programB.id } }), 0);
  assert.equal(await db.curriculumMapTerm.count({ where: { mapId: map.id } }), 5);
  assert.equal(await db.courseCurricularDocument.count({ where: { mapId: map.id, status: "CURRENT" } }), 1);
  assert.equal(await db.courseCurricularDocument.count({ where: { mapId: map.id, status: { in: ["OBSOLETE", "ARCHIVED"] } } }), 1);
  assert.equal(await db.courseCurricularDocument.count({ where: { mapId: map.id, status: "CURRENT", references: { some: { reference: { type: "RA" } } } } }), 1);
});
