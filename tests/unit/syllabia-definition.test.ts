import "dotenv/config";
import assert from "node:assert/strict";
import test from "node:test";
import { assertSyllabiaOwnContent, canTransitionSyllabiaDefinition, curricularReferenceIdsFromContent, isSyllabiaSourceOutdated, permissionForSyllabiaTransition } from "../../src/lib/syllabia/definitions.ts";
import { toEvalIASyllabiaContract, toPlaneaIASyllabiaContract, toSyllabiaCourseDefinitionContract } from "../../src/lib/syllabia/contract.ts";

test("SyllabIA extrae solo referencias curriculares de actividades y evidencias", () => {
  const content = {
    activities: [{ title: "Caso", referenceIds: [12, 12, 0, "13"] }],
    evidences: [{ title: "Informe", referenceIds: [14] }],
    bibliography: [{ title: "No es una referencia curricular", id: 99 }],
  };
  assert.deepEqual(curricularReferenceIdsFromContent(content), [12, 14]);
});

test("SyllabIA ignora estructuras de contenido inválidas sin inventar referencias", () => {
  assert.deepEqual(curricularReferenceIdsFromContent(null), []);
  assert.deepEqual(curricularReferenceIdsFromContent({ activities: [{ referenceIds: ["RA-01", -1] }] }), []);
});

test("SyllabIA detecta cambios de la fuente sin considerar desactualizado el contenido propio", () => {
  const context = { map: { id: 10, version: 2, status: "CURRENT", documents: [{ id: 20, version: 3, status: "CURRENT", updatedAt: new Date("2026-12-10T00:00:00.000Z"), references: [{ reference: { id: 30, updatedAt: new Date("2026-12-10T00:00:00.000Z") } }] }] } } as never;
  const current = { sourceMapId: 10, sourceMapVersion: 2, sourceDocumentId: 20, sourceDocumentVersion: 3, sourceFingerprint: JSON.stringify({ mapId: 10, mapVersion: 2, mapStatus: "CURRENT", documentId: 20, documentVersion: 3, documentStatus: "CURRENT", documentUpdatedAt: "2026-12-10T00:00:00.000Z", references: [[30, "2026-12-10T00:00:00.000Z"]] }) };
  assert.equal(isSyllabiaSourceOutdated(current, context), false);
  assert.equal(isSyllabiaSourceOutdated({ ...current, sourceDocumentVersion: 4 }, context), true);
});

test("SyllabIA aplica transiciones de estado y permisos mínimos", () => {
  assert.equal(canTransitionSyllabiaDefinition("DRAFT", "IN_REVIEW"), true);
  assert.equal(permissionForSyllabiaTransition("DRAFT", "IN_REVIEW"), "curricular.edit");
  assert.equal(canTransitionSyllabiaDefinition("IN_REVIEW", "DRAFT"), true);
  assert.equal(permissionForSyllabiaTransition("IN_REVIEW", "DRAFT"), "curricular.review");
  assert.equal(canTransitionSyllabiaDefinition("APPROVED", "PUBLISHED"), true);
  assert.equal(permissionForSyllabiaTransition("APPROVED", "PUBLISHED"), "curricular.publish");
  assert.equal(canTransitionSyllabiaDefinition("PUBLISHED", "DRAFT"), false);
  assert.equal(canTransitionSyllabiaDefinition("DRAFT", "PUBLISHED"), false);
});

test("SyllabIA rechaza campos que pertenecen a otros módulos", () => {
  for (const field of ["curriculumMap", "competencies", "learningOutcomes", "academicPeriod", "sessions", "groups", "teachers", "schedule", "rooms", "grades", "qualifications"]) {
    assert.throws(() => assertSyllabiaOwnContent({ nested: { [field]: "valor no permitido" } }), /no gestiona/);
  }
  assert.doesNotThrow(() => assertSyllabiaOwnContent({ description: "Texto", objectives: "", academicPeriod: null }));
  assert.doesNotThrow(() => assertSyllabiaOwnContent({ topics: [{ title: "Álgebra" }], activities: [{ referenceIds: [4] }] }));
  assert.doesNotThrow(() => assertSyllabiaOwnContent({ agenda: [{ classSession: "Semana 1", contents: "Introducción" }] }));
});

test("SyllabIA expone un contrato versionado sin filas Prisma ni período académico", () => {
  const contract = toSyllabiaCourseDefinitionContract({
    id: 1, institutionId: 2, programId: 3, courseId: 4, version: 1, status: "DRAFT",
    sourceMapId: 5, sourceMapVersion: 2, sourceDocumentId: 6, sourceDocumentVersion: 3, sourceOutdated: false,
    content: { topics: [] }, entryProfile: {}, exitProfile: {}, masteryCriteria: {},
    references: [{ referenceId: 7, relationLabel: "RA asociado", reference: { type: "RA", code: "RA-01", title: "Resolver problemas" } }],
  });
  assert.equal(contract.contractVersion, "syllabia-course-definition.v1");
  assert.deepEqual(contract.definition.source, { mapId: 5, mapVersion: 2, documentId: 6, documentVersion: 3, outdated: false });
  assert.equal(contract.definition.references[0].id, 7);
  assert.equal("academicPeriod" in contract.definition, false);
  assert.throws(() => toPlaneaIASyllabiaContract(contract), /publicadas/);
  assert.equal(toEvalIASyllabiaContract(contract).contractVersion, "evalia-syllabia-mastery.v1");
  assert.equal(toEvalIASyllabiaContract(contract).masteryCriteria !== undefined, true);
  assert.equal("source" in toEvalIASyllabiaContract(contract), false);
});

test("PlaneaIA recibe solo definiciones publicadas", () => {
  const contract = toSyllabiaCourseDefinitionContract({
    id: 9, institutionId: 2, programId: 3, courseId: 4, version: 2, status: "PUBLISHED",
    sourceMapId: 5, sourceMapVersion: 4, sourceDocumentId: 6, sourceDocumentVersion: 5, sourceOutdated: false,
    content: { activities: [] }, entryProfile: {}, exitProfile: {}, masteryCriteria: {}, references: [],
  });
  const output = toPlaneaIASyllabiaContract(contract);
  assert.equal(output.contractVersion, "planeaia-syllabia-definition.v1");
  assert.equal(output.definitionId, 9);
  assert.equal("source" in output, false);
});
