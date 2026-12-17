export const syllabiaCourseDefinitionContractVersion = "syllabia-course-definition.v1" as const;

type JsonValue = unknown;

export type SyllabiaCourseDefinitionContract = {
  contractVersion: typeof syllabiaCourseDefinitionContractVersion;
  definition: {
    id: number;
    institutionId: number;
    programId: number;
    courseId: number;
    version: number;
    status: "DRAFT" | "IN_REVIEW" | "APPROVED" | "PUBLISHED";
    source: {
      mapId: number;
      mapVersion: number;
      documentId: number;
      documentVersion: number;
      outdated: boolean;
    };
    content: JsonValue;
    entryProfile: JsonValue;
    exitProfile: JsonValue;
    masteryCriteria: JsonValue;
    references: Array<{
      id: number;
      type: string;
      code: string;
      title: string;
      titleEnglish?: string | null;
      relationLabel: string | null;
      scopeLabel?: string | null;
        origin?: string;
        scope?: string;
        version?: number;
        status?: string;
        immutable?: boolean;
        framework?: { code: string; name: string; version: string } | null;
        relationships?: Array<{ id: number; toReferenceId: number; relationType: string; version: number }>;
    }>;
    activities: Array<{
      id: number;
      name: string;
      description: string | null;
      modality: string | null;
      dedicationMinutes: number | null;
      position: number;
      status: string;
      activityType: { id: number; baseCode: string; label: string; version: number };
      references: Array<{ id: number; type: string; code: string; title: string; relationType: string }>;
    }>;
  };
};

export type SyllabiaCourseDefinitionContractInput = {
  id: number;
  institutionId: number;
  programId: number;
  courseId: number;
  version: number;
  status: SyllabiaCourseDefinitionContract["definition"]["status"];
  sourceMapId: number;
  sourceMapVersion: number;
  sourceDocumentId: number;
  sourceDocumentVersion: number;
  sourceOutdated: boolean;
  content: JsonValue;
  entryProfile: JsonValue;
  exitProfile: JsonValue;
  masteryCriteria: JsonValue;
  references: Array<{
    referenceId: number;
    relationLabel: string | null;
    reference: {
      type: string;
      code: string;
      title: string;
      titleEnglish?: string | null;
      origin?: string;
      scope?: string;
      scopeLabel?: string | null;
      version?: number;
      status?: string;
      immutable?: boolean;
      framework?: { code: string; name: string; version: string } | null;
      relationships?: Array<{ id: number; toReferenceId: number; relationType: string; version: number }>;
    };
  }>;
  activities?: SyllabiaCourseDefinitionContract["definition"]["activities"];
};

/** Serializa solo el contrato público; no retorna la fila Prisma ni sus relaciones internas. */
export function toSyllabiaCourseDefinitionContract(input: SyllabiaCourseDefinitionContractInput): SyllabiaCourseDefinitionContract {
  return {
    contractVersion: syllabiaCourseDefinitionContractVersion,
    definition: {
      id: input.id,
      institutionId: input.institutionId,
      programId: input.programId,
      courseId: input.courseId,
      version: input.version,
      status: input.status,
      source: {
        mapId: input.sourceMapId,
        mapVersion: input.sourceMapVersion,
        documentId: input.sourceDocumentId,
        documentVersion: input.sourceDocumentVersion,
        outdated: input.sourceOutdated,
      },
      content: input.content,
      entryProfile: input.entryProfile,
      exitProfile: input.exitProfile,
      masteryCriteria: input.masteryCriteria,
      references: input.references.map(({ referenceId, relationLabel, reference }) => ({ id: referenceId, type: reference.type, code: reference.code, title: reference.title, titleEnglish: reference.titleEnglish, relationLabel, scopeLabel: reference.scopeLabel, origin: reference.origin, scope: reference.scope, version: reference.version, status: reference.status, immutable: reference.immutable, framework: reference.framework, relationships: reference.relationships })),
      activities: input.activities ?? [],
    },
  };
}

export type PlaneaIASyllabiaContract = {
  contractVersion: "planeaia-syllabia-definition.v1";
  definitionId: number;
  programId: number;
  courseId: number;
  version: number;
  content: JsonValue;
  references: SyllabiaCourseDefinitionContract["definition"]["references"];
  activities: SyllabiaCourseDefinitionContract["definition"]["activities"];
};

export function toPlaneaIASyllabiaContract(contract: SyllabiaCourseDefinitionContract): PlaneaIASyllabiaContract {
  if (contract.definition.status !== "PUBLISHED") throw new Error("PlaneaIA solo puede consumir definiciones publicadas.");
  return {
    contractVersion: "planeaia-syllabia-definition.v1",
    definitionId: contract.definition.id,
    programId: contract.definition.programId,
    courseId: contract.definition.courseId,
    version: contract.definition.version,
    content: contract.definition.content,
    references: contract.definition.references,
    activities: contract.definition.activities,
  };
}

export type EvalIASyllabiaContract = {
  contractVersion: "evalia-syllabia-mastery.v1";
  definitionId: number;
  programId: number;
  courseId: number;
  definitionVersion: number;
  masteryCriteria: JsonValue;
  references: SyllabiaCourseDefinitionContract["definition"]["references"];
  activities: SyllabiaCourseDefinitionContract["definition"]["activities"];
};

export function toEvalIASyllabiaContract(contract: SyllabiaCourseDefinitionContract): EvalIASyllabiaContract {
  return {
    contractVersion: "evalia-syllabia-mastery.v1",
    definitionId: contract.definition.id,
    programId: contract.definition.programId,
    courseId: contract.definition.courseId,
    definitionVersion: contract.definition.version,
    masteryCriteria: contract.definition.masteryCriteria,
    references: contract.definition.references,
    activities: contract.definition.activities,
  };
}

export type ImpactIASyllabiaContract = {
  contractVersion: "impactia-syllabia-coverage.v1";
  definitionId: number;
  programId: number;
  courseId: number;
  definitionVersion: number;
  references: SyllabiaCourseDefinitionContract["definition"]["references"];
  activities: SyllabiaCourseDefinitionContract["definition"]["activities"];
};

export function toImpactIASyllabiaContract(contract: SyllabiaCourseDefinitionContract): ImpactIASyllabiaContract {
  if (contract.definition.status !== "PUBLISHED") throw new Error("ImpactIA solo puede consumir definiciones publicadas.");
  return { contractVersion: "impactia-syllabia-coverage.v1", definitionId: contract.definition.id, programId: contract.definition.programId, courseId: contract.definition.courseId, definitionVersion: contract.definition.version, references: contract.definition.references, activities: contract.definition.activities };
}
