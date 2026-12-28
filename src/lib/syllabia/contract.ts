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

export const planeaIASyllabiaContractVersionV2 = "planeaia-syllabia-definition.v2" as const;

export type PlaneaIASyllabiaAgendaItem = {
  id: string;
  position: number;
  sessionLabel: string;
  week: number | null;
  topic: string;
  learningOutcomes: string[];
  activities: string[];
  resources: string[];
  teacherStrategy: string[];
  studentStrategy: string[];
  teacherHours: number | null;
  independentHours: number | null;
  objectiveCodes: string[];
  relationKeys: string[];
  complete: boolean;
};

export type PlaneaIASyllabiaAgenda = {
  status: "COMPLETE" | "INCOMPLETE";
  items: PlaneaIASyllabiaAgendaItem[];
  incompleteItems: Array<{ id: string; missingFields: Array<"sessionLabel" | "topic"> }>;
};

export type PlaneaIASyllabiaContractV2 = {
  contractVersion: typeof planeaIASyllabiaContractVersionV2;
  definitionId: number;
  programId: number;
  courseId: number;
  version: number;
  content: JsonValue;
  agenda: PlaneaIASyllabiaAgenda;
  references: SyllabiaCourseDefinitionContract["definition"]["references"];
  activities: SyllabiaCourseDefinitionContract["definition"]["activities"];
};

const recordValue = (value: unknown): Record<string, unknown> => value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};

const textValue = (value: unknown): string => typeof value === "string" ? value.trim() : typeof value === "number" && Number.isFinite(value) ? String(value) : "";

const stringList = (value: unknown): string[] => {
  if (Array.isArray(value)) return value.flatMap((item) => typeof item === "string" && item.trim() ? [item.trim()] : []);
  if (typeof value === "string" && value.trim()) return value.split(",").map((item) => item.trim()).filter(Boolean);
  return [];
};

const numberValue = (value: unknown): number | null => {
  const parsed = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value.replace(",", ".")) : NaN;
  return Number.isFinite(parsed) ? parsed : null;
};

const weekValue = (value: unknown): number | null => {
  const text = textValue(value);
  const match = text.match(/(?:semana|week)\s*([0-9]+)/i) ?? text.match(/^([0-9]+)$/);
  return match ? Number(match[1]) : null;
};

function normalizePlaneaIAAgenda(content: JsonValue): PlaneaIASyllabiaAgenda {
  const contentRecord = recordValue(content);
  const rawAgenda = Array.isArray(contentRecord.agenda) ? contentRecord.agenda : [];
  const items = rawAgenda.map((rawItem, index): PlaneaIASyllabiaAgendaItem => {
    const item = recordValue(rawItem);
    const sessionLabel = textValue(item.classSession ?? item.session ?? item.week);
    const topic = textValue(item.contents ?? item.content ?? item.topic ?? item.title);
    const teacherStrategy = stringList(item.teacherStrategy);
    const studentStrategy = stringList(item.studentStrategy);
    const activities = stringList(item.activities ?? item.activity);
    const derivedActivities = activities.length ? activities : [...teacherStrategy, ...studentStrategy].filter((value, activityIndex, values) => values.indexOf(value) === activityIndex);
    const id = textValue(item.id) || `agenda-${index + 1}`;
    const objectiveCodes = stringList(item.objectiveCodes ?? item.objectiveCode);
    const relationKeys = stringList(item.relationKeys).filter((value) => value.includes("/"));
    const learningOutcomes = stringList(item.learningOutcomes ?? item.outcomes ?? item.results ?? item.result);
    const resources = stringList(item.resources);
    return {
      id,
      position: index + 1,
      sessionLabel,
      week: weekValue(item.week ?? sessionLabel),
      topic,
      learningOutcomes,
      activities: derivedActivities,
      resources,
      teacherStrategy,
      studentStrategy,
      teacherHours: numberValue(item.teacherHours),
      independentHours: numberValue(item.independentHours),
      objectiveCodes,
      relationKeys,
      complete: Boolean(sessionLabel && topic),
    };
  });
  const incompleteItems = items.flatMap((item) => {
    const missingFields: Array<"sessionLabel" | "topic"> = [];
    if (!item.sessionLabel) missingFields.push("sessionLabel");
    if (!item.topic) missingFields.push("topic");
    return missingFields.length ? [{ id: item.id, missingFields }] : [];
  });
  return { status: items.length > 0 && incompleteItems.length === 0 ? "COMPLETE" : "INCOMPLETE", items, incompleteItems };
}

/** Expone a PlaneaIA una agenda publicada normalizada sin mutar ni completar la fuente. */
export function toPlaneaIASyllabiaContractV2(contract: SyllabiaCourseDefinitionContract): PlaneaIASyllabiaContractV2 {
  if (contract.definition.status !== "PUBLISHED" && contract.definition.status !== "DRAFT") throw new Error("PlaneaIA solo puede consumir definiciones de SyllabIA en borrador o publicadas.");
  return {
    contractVersion: planeaIASyllabiaContractVersionV2,
    definitionId: contract.definition.id,
    programId: contract.definition.programId,
    courseId: contract.definition.courseId,
    version: contract.definition.version,
    content: contract.definition.content,
    agenda: normalizePlaneaIAAgenda(contract.definition.content),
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
