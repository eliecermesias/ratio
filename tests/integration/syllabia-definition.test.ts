import "dotenv/config";
import assert from "node:assert/strict";
import test from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client.ts";
import { createSyllabiaDefinition } from "../../src/lib/syllabia/definitions.ts";

const connectionString = process.env.DATABASE_URL;
const prisma = connectionString ? new PrismaClient({ adapter: new PrismaPg({ connectionString }) }) : undefined;

test("SyllabIA conserva definiciones versionadas y aisladas de CurricIA sin período académico", { skip: !prisma }, async (t) => {
  const db = prisma!;
  const suffix = Date.now();
  const alice = await db.user.create({ data: { email: `syllabia-${suffix}@example.test` } });
  const institutionA = await db.institution.create({ data: { sniesCode: `SA${suffix}`.slice(0, 20), officialName: "IES SyllabIA A", normalizedName: "ies syllabia a", campusType: "PRINCIPAL", sector: "PRIVADO", academicCharacter: "UNIVERSIDAD", legalNature: "Prueba", officialStatus: "ACTIVE", departmentName: "Bogotá D.C.", municipalityName: "Bogotá", sourceKind: "MANUAL_VERIFIED" } });
  const institutionB = await db.institution.create({ data: { sniesCode: `SB${suffix}`.slice(0, 20), officialName: "IES SyllabIA B", normalizedName: "ies syllabia b", campusType: "PRINCIPAL", sector: "PRIVADO", academicCharacter: "UNIVERSIDAD", legalNature: "Prueba", officialStatus: "ACTIVE", departmentName: "Antioquia", municipalityName: "Medellín", sourceKind: "MANUAL_VERIFIED" } });
  const programA = await db.academicProgramCatalogEntry.create({ data: { institutionId: institutionA.id, sniesCode: `SPA${suffix}`.slice(0, 12), officialName: "Programa SyllabIA A", normalizedName: "programa syllabia a", officialStatus: "ACTIVE", academicLevel: "PREGRADO", educationLevel: "UNIVERSITARIO", modality: "PRESENCIAL", sourceKind: "MANUAL_VERIFIED" } });
  const programB = await db.academicProgramCatalogEntry.create({ data: { institutionId: institutionB.id, sniesCode: `SPB${suffix}`.slice(0, 12), officialName: "Programa SyllabIA B", normalizedName: "programa syllabia b", officialStatus: "ACTIVE", academicLevel: "PREGRADO", educationLevel: "UNIVERSITARIO", modality: "VIRTUAL", sourceKind: "MANUAL_VERIFIED" } });
  const map = await db.curriculumMap.create({ data: { institutionId: institutionA.id, programId: programA.id, createdById: alice.id, status: "CURRENT", terms: { create: { number: 1, label: "Semestre 1" } } }, include: { terms: true } });
  const course = await db.academicCourseCatalog.create({ data: { institutionId: institutionA.id, code: `SYC-${suffix}`, name: "Fundamentos SyllabIA", credits: 3 } });
  await db.curriculumMapCourse.create({ data: { mapId: map.id, termId: map.terms[0]!.id, courseId: course.id } });
  const document = await db.courseCurricularDocument.create({ data: { institutionId: institutionA.id, programId: programA.id, mapId: map.id, courseId: course.id, academicPeriod: "2027-1", label: "Programa analítico", status: "CURRENT", version: 3, createdById: alice.id } });
  const reference = await db.curricularReference.create({ data: { institutionId: institutionA.id, programId: programA.id, type: "RA", code: `RA-${suffix}`, title: "Integra conocimientos del curso" } });
  const definition = await db.syllabiaCourseDefinition.create({
    data: {
      institutionId: institutionA.id,
      programId: programA.id,
      courseId: course.id,
      sourceMapId: map.id,
      sourceDocumentId: document.id,
      sourceMapVersion: map.version,
      sourceDocumentVersion: document.version,
      sourceFingerprint: `fingerprint-${suffix}`,
      content: { units: [{ title: "Unidad 1" }] },
      entryProfile: { knowledge: ["Conceptos básicos"] },
      exitProfile: { capabilities: ["Integra conocimientos"] },
      masteryCriteria: { [reference.id]: { observable: "Resuelve un caso" } },
      references: { create: { referenceId: reference.id, relationLabel: "resultado principal" } },
      createdById: alice.id,
    },
    include: { references: true },
  });

  t.after(async () => {
    await db.syllabiaDefinitionReference.deleteMany({ where: { definitionId: definition.id } });
    await db.syllabiaCourseDefinition.deleteMany({ where: { id: definition.id } });
    await db.courseDocumentReference.deleteMany({ where: { referenceId: reference.id } });
    await db.curricularReference.delete({ where: { id: reference.id } });
    await db.courseCurricularDocument.delete({ where: { id: document.id } });
    await db.curriculumMapCourse.deleteMany({ where: { mapId: map.id } });
    await db.academicCourseCatalog.delete({ where: { id: course.id } });
    await db.curriculumMapTerm.deleteMany({ where: { mapId: map.id } });
    await db.curriculumMap.delete({ where: { id: map.id } });
    await db.academicProgramCatalogEntry.deleteMany({ where: { id: { in: [programA.id, programB.id] } } });
    await db.user.delete({ where: { id: alice.id } });
    await db.institution.deleteMany({ where: { id: { in: [institutionA.id, institutionB.id] } } });
    await db.$disconnect();
  });

  const stored = await db.syllabiaCourseDefinition.findUniqueOrThrow({ where: { id: definition.id }, include: { sourceMap: true, sourceDocument: true, references: true } });
  assert.equal(stored.institutionId, institutionA.id);
  assert.equal(stored.sourceMapVersion, map.version);
  assert.equal(stored.sourceDocumentVersion, document.version);
  assert.equal(stored.references[0]?.referenceId, reference.id);
  assert.deepEqual(stored.content, { units: [{ title: "Unidad 1" }] });
  assert.equal("academicPeriod" in stored, false);
  assert.equal(await db.syllabiaCourseDefinition.count({ where: { institutionId: institutionB.id } }), 0);
  assert.equal(await db.syllabiaCourseDefinition.count({ where: { programId: programB.id } }), 0);

  const nextVersion = await db.syllabiaCourseDefinition.create({ data: { institutionId: institutionA.id, programId: programA.id, courseId: course.id, sourceMapId: map.id, sourceDocumentId: document.id, sourceMapVersion: map.version + 1, sourceDocumentVersion: document.version + 1, sourceFingerprint: `fingerprint-next-${suffix}`, content: { units: [{ title: "Unidad 2 nueva" }] }, entryProfile: {}, exitProfile: {}, masteryCriteria: {}, version: definition.version + 1, replacesId: definition.id, createdById: alice.id } });
  assert.equal(nextVersion.replacesId, definition.id);
  assert.deepEqual((await db.syllabiaCourseDefinition.findUniqueOrThrow({ where: { id: definition.id } })).content, { units: [{ title: "Unidad 1" }] });
  await db.syllabiaCourseDefinition.delete({ where: { id: nextVersion.id } });
});

test("SyllabIA rechaza crear una definición sin contexto institucional vigente", { skip: !prisma }, async (t) => {
  const db = prisma!;
  const suffix = Date.now();
  const user = await db.user.create({ data: { email: `syllabia-no-context-${suffix}@example.test` } });
  const institution = await db.institution.create({ data: { sniesCode: `SN${suffix}`.slice(0, 20), officialName: "IES SyllabIA sin contexto", normalizedName: "ies syllabia sin contexto", campusType: "PRINCIPAL", sector: "PRIVADO", academicCharacter: "UNIVERSIDAD", legalNature: "Prueba", officialStatus: "ACTIVE", departmentName: "Bogotá D.C.", municipalityName: "Bogotá", sourceKind: "MANUAL_VERIFIED" } });
  const program = await db.academicProgramCatalogEntry.create({ data: { institutionId: institution.id, sniesCode: `SNP${suffix}`.slice(0, 12), officialName: "Programa sin contexto", normalizedName: "programa sin contexto", officialStatus: "ACTIVE", academicLevel: "PREGRADO", educationLevel: "UNIVERSITARIO", modality: "PRESENCIAL", sourceKind: "MANUAL_VERIFIED" } });
  const course = await db.academicCourseCatalog.create({ data: { institutionId: institution.id, code: `SNC-${suffix}`, name: "Curso sin contexto", credits: 1 } });
  t.after(async () => {
    await db.auditEvent.deleteMany({ where: { actorId: user.id } });
    await db.academicCourseCatalog.delete({ where: { id: course.id } });
    await db.academicProgramCatalogEntry.delete({ where: { id: program.id } });
    await db.user.delete({ where: { id: user.id } });
    await db.institution.delete({ where: { id: institution.id } });
    await db.$disconnect();
  });

  await assert.rejects(() => createSyllabiaDefinition({ userId: user.id, programId: program.id, courseId: course.id }), /contexto institucional|responsabilidad|asignación/i);
  assert.equal(await db.syllabiaCourseDefinition.count({ where: { programId: program.id } }), 0);
});

