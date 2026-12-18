export const ratioAiContractVersion = "ratio-ai-context.v1" as const;

export type RatioAiModule = "CURRICIA" | "SYLLABIA" | "PLANEIA" | "GENERAIA" | "EVALIA" | "IMPACTIA" | "GOVERNAIA" | "VITAEIA";
export type RatioAiProposalKind = "SESSION_PLAN" | "MATERIAL_RECOMMENDATIONS" | "RESOURCE_SUGGESTIONS" | "DOCUMENT_DRAFT";
export type RatioAiToolName = "read_syllabia_agenda" | "read_session_context" | "search_materials" | "check_resource_availability" | "draft_resource_request" | "draft_document";

export type RatioAiScope = {
  institutionId: number;
  programId?: number;
  courseId?: number;
  academicPeriodId?: number;
  groupId?: number;
  sessionId?: number;
  teachingAssignmentId?: number;
};

export type RatioAiContext = {
  contractVersion: typeof ratioAiContractVersion;
  userId: number;
  institutionId: number;
  module: RatioAiModule;
  purpose: string;
  scope: RatioAiScope;
  role?: string;
  sensitiveDataAllowed?: false;
};

export type RatioAiProposal<T = unknown> = {
  contractVersion: "ratio-ai-proposal.v1";
  kind: RatioAiProposalKind;
  status: "DRAFT";
  reviewed: false;
  generatedAt: string;
  context: Pick<RatioAiContext, "institutionId" | "module" | "scope">;
  sourceReferences: string[];
  content: T;
};

export type RatioAiToolDefinition<Input = unknown, Output = unknown> = {
  name: RatioAiToolName;
  description: string;
  readOnly: boolean;
  requiredScope: Array<keyof RatioAiScope>;
  execute: (input: Input, context: RatioAiContext) => Promise<Output>;
};

export class RatioAiContextError extends Error {
  readonly code: "MISSING_INSTITUTION" | "INVALID_USER" | "INVALID_SCOPE" | "MISSING_PURPOSE" | "INVALID_MODULE";

  constructor(code: RatioAiContextError["code"]) {
    super(code);
    this.name = "RatioAiContextError";
    this.code = code;
  }
}

const modules = new Set<RatioAiModule>(["CURRICIA", "SYLLABIA", "PLANEIA", "GENERAIA", "EVALIA", "IMPACTIA", "GOVERNAIA", "VITAEIA"]);

function positiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

export function assertRatioAiContext(context: RatioAiContext): RatioAiContext {
  if (!positiveInteger(context.userId)) throw new RatioAiContextError("INVALID_USER");
  if (!positiveInteger(context.institutionId) || context.scope.institutionId !== context.institutionId) throw new RatioAiContextError("MISSING_INSTITUTION");
  if (!modules.has(context.module)) throw new RatioAiContextError("INVALID_MODULE");
  if (!context.purpose.trim()) throw new RatioAiContextError("MISSING_PURPOSE");
  if (Object.entries(context.scope).some(([key, value]) => key !== "institutionId" && value !== undefined && !positiveInteger(value))) throw new RatioAiContextError("INVALID_SCOPE");
  return context;
}

export function toRatioAiSafeContext(context: RatioAiContext): RatioAiContext {
  assertRatioAiContext(context);
  return {
    contractVersion: ratioAiContractVersion,
    userId: context.userId,
    institutionId: context.institutionId,
    module: context.module,
    purpose: context.purpose.trim(),
    scope: { ...context.scope },
    ...(context.role ? { role: context.role } : {}),
    sensitiveDataAllowed: false,
  };
}

export function createRatioAiToolRegistry(tools: RatioAiToolDefinition[]) {
  const registry = new Map<RatioAiToolName, RatioAiToolDefinition>();
  for (const tool of tools) {
    if (registry.has(tool.name)) throw new Error(`Herramienta duplicada: ${tool.name}`);
    registry.set(tool.name, tool);
  }
  return {
    get(name: RatioAiToolName) {
      return registry.get(name);
    },
    list() {
      return [...registry.values()];
    },
  };
}

export type RatioAiToolHandlers = Partial<Record<RatioAiToolName, RatioAiToolDefinition["execute"]>>;

export function createDefaultRatioAiToolRegistry(handlers: RatioAiToolHandlers = {}) {
  const definitions: Array<Omit<RatioAiToolDefinition, "execute">> = [
    { name: "read_syllabia_agenda", description: "Consulta la agenda publicada de SyllabIA", readOnly: true, requiredScope: ["programId", "courseId"] },
    { name: "read_session_context", description: "Consulta el contexto autorizado de una sesión", readOnly: true, requiredScope: ["sessionId"] },
    { name: "search_materials", description: "Busca materiales relacionados con el contexto académico", readOnly: true, requiredScope: ["courseId"] },
    { name: "check_resource_availability", description: "Consulta disponibilidad de recursos académicos", readOnly: true, requiredScope: ["sessionId"] },
    { name: "draft_resource_request", description: "Prepara un borrador de solicitud de recursos", readOnly: false, requiredScope: ["sessionId"] },
    { name: "draft_document", description: "Prepara un borrador documental", readOnly: false, requiredScope: ["institutionId"] },
  ];
  return createRatioAiToolRegistry(definitions.map((definition) => ({ ...definition, execute: handlers[definition.name] ?? (async () => { throw new Error(`Herramienta sin implementación: ${definition.name}`); }) })));
}

export function canRunRatioAiTool(tool: RatioAiToolDefinition, context: RatioAiContext) {
  assertRatioAiContext(context);
  return tool.requiredScope.every((scopeKey) => scopeKey in context.scope && context.scope[scopeKey] !== undefined);
}
