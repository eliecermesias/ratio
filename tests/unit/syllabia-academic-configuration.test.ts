import "dotenv/config";
import assert from "node:assert/strict";
import test from "node:test";
import { baseSyllabiaActivityTypes } from "../../src/lib/syllabia/academic-configuration.ts";
import { assertNoCurricularSourceMutation } from "../../src/lib/syllabia/definitions.ts";
import { toSyllabiaCourseDefinitionContract } from "../../src/lib/syllabia/contract.ts";

test("el catálogo base de SyllabIA contiene estrategias didácticas únicas y en español", () => {
  assert.ok(baseSyllabiaActivityTypes.length >= 10);
  assert.equal(new Set(baseSyllabiaActivityTypes.map((item) => item.baseCode)).size, baseSyllabiaActivityTypes.length);
  assert.ok(baseSyllabiaActivityTypes.some((item) => item.label.includes("Laboratorio")));
  assert.ok(baseSyllabiaActivityTypes.some((item) => item.label.includes("Evaluación")));
});

test("SyllabIA permite relaciones del curso, pero rechaza contenido curricular fuente", () => {
  assert.doesNotThrow(() => assertNoCurricularSourceMutation({ outcomeRelations: [{ referenceId: 10, level: "R" }], competencyRaRelations: [{ competencyId: 11, outcomeId: 10 }] }));
  assert.throws(() => assertNoCurricularSourceMutation({ curricularReferences: [{ code: "ABET-SO-1", title: "Texto fuente", version: 1 }] }), /no puede modificar/);
  assert.throws(() => assertNoCurricularSourceMutation({ frameworkCriteria: [{ code: "SO-1" }] }), /no puede modificar/);
});

test("el contrato expone metadatos fuente y actividades sin persistencia Prisma", () => {
  const contract = toSyllabiaCourseDefinitionContract({
    id: 1, institutionId: 2, programId: 3, courseId: 4, version: 1, status: "PUBLISHED", sourceMapId: 5, sourceMapVersion: 1, sourceDocumentId: 6, sourceDocumentVersion: 1, sourceOutdated: false, content: {}, entryProfile: {}, exitProfile: {}, masteryCriteria: {},
    references: [{ referenceId: 7, relationLabel: "ABET → RA", reference: { type: "FRAMEWORK_CRITERION", code: "SO-1", title: "Criterio", origin: "ACADEMIC_FRAMEWORK", version: 1, immutable: true, framework: { code: "ABET", name: "ABET", version: "2025" }, relationships: [{ id: 8, toReferenceId: 9, relationType: "SATISFIES", version: 1 }] } }],
    activities: [{ id: 10, name: "Taller", description: "Contexto", modality: "Presencial", dedicationMinutes: 90, position: 0, status: "ACTIVE", activityType: { id: 11, baseCode: "WORKSHOP", label: "Taller", version: 1 }, references: [{ id: 9, type: "RA", code: "RA-01", title: "Resultado", relationType: "RA" }] }],
  });
  assert.equal(contract.definition.references[0]?.immutable, true);
  assert.equal(contract.definition.activities[0]?.activityType.baseCode, "WORKSHOP");
  assert.equal("frameworkId" in (contract.definition.references[0] ?? {}), false);
});
