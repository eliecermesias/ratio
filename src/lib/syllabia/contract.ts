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
      relationLabel: string | null;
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
    reference: { type: string; code: string; title: string };
  }>;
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
      references: input.references.map(({ referenceId, relationLabel, reference }) => ({ id: referenceId, type: reference.type, code: reference.code, title: reference.title, relationLabel })),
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
  };
}
