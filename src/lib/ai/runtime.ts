import type { PrismaClient } from "../../generated/prisma/client.ts";
import type { AiProviderKind } from "../../generated/prisma/enums.ts";
import { canRunRatioAiTool, toRatioAiSafeContext, type RatioAiContext, type RatioAiToolDefinition, type RatioAiToolName } from "./contracts.ts";

export class RatioAiRuntimeError extends Error {
  readonly code: "TOOL_NOT_ALLOWED" | "CONTEXT_INVALID";

  constructor(code: RatioAiRuntimeError["code"]) {
    super(code);
    this.name = "RatioAiRuntimeError";
    this.code = code;
  }
}

export type RatioAiExecutionResult = {
  response: string;
  provider: AiProviderKind;
  usedFallback: boolean;
};

type PersonalAiRequestInput = {
  userId: number;
  prompt: string;
  institutionId?: number;
  programId?: number;
  courseId?: number;
  fetcher?: typeof fetch;
};

type PersonalAiExecutor = (db: PrismaClient, input: PersonalAiRequestInput) => Promise<RatioAiExecutionResult>;

const defaultPersonalAiExecutor: PersonalAiExecutor = async (db, input) => {
  const { executePersonalAiRequest } = await import("./execute.ts");
  const result = await executePersonalAiRequest(db, input);
  return { response: result.response, provider: result.kind, usedFallback: result.usedFallback };
};

export type RatioAiRuntimeInput = {
  context: RatioAiContext;
  tool: RatioAiToolDefinition;
  prompt: string;
  fetcher?: typeof fetch;
  responseFormat?: "json";
  responseSchema?: Record<string, unknown>;
  maxOutputTokens?: number;
};

export async function executeRatioAiTask(db: PrismaClient, input: RatioAiRuntimeInput, executor: PersonalAiExecutor = defaultPersonalAiExecutor): Promise<RatioAiExecutionResult> {
  let safeContext: RatioAiContext;
  try {
    safeContext = toRatioAiSafeContext(input.context);
  } catch {
    throw new RatioAiRuntimeError("CONTEXT_INVALID");
  }
  if (!canRunRatioAiTool(input.tool, safeContext)) throw new RatioAiRuntimeError("TOOL_NOT_ALLOWED");
  const result = await executor(db, {
    userId: safeContext.userId,
    prompt: input.prompt,
    institutionId: safeContext.institutionId,
    programId: safeContext.scope.programId,
    courseId: safeContext.scope.courseId,
    fetcher: input.fetcher,
    ...(input.responseFormat ? { responseFormat: input.responseFormat } : {}),
    ...(input.responseSchema ? { responseSchema: input.responseSchema } : {}),
    ...(input.maxOutputTokens ? { maxOutputTokens: input.maxOutputTokens } : {}),
  });
  return result;
}

export function isRatioAiToolName(value: string): value is RatioAiToolName {
  return ["read_syllabia_agenda", "read_session_context", "search_materials", "check_resource_availability", "draft_resource_request", "draft_document"].includes(value as RatioAiToolName);
}
