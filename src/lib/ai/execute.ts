import type { PrismaClient } from "../../generated/prisma/client.ts";
import { AiProviderKind } from "../../generated/prisma/enums.ts";
import { UserAiConnectionRepository } from "./connections-repository.ts";
import { AiProviderError, canUseFallback, createApiKeyAdapter, createOllamaLocalAdapter, createRatioManagedOnlineAdapter, ollamaLocalConfig, ratioManagedOnlineConfig, type AiFailureKind } from "./provider-adapters.ts";
import { copilotPreviewIsEnabled, createCopilotChatPreviewAdapter, parseCopilotTokenBundle, refreshCopilotToken } from "./copilot-chat-preview.ts";
import { secretStoreFromEnvironment } from "../security/secret-store.ts";
import { authorizeInstitutionalAction } from "../institutional-authorization.ts";

export class AiExecutionError extends Error {
  readonly code: "NOT_CONFIGURED" | "CONTEXT_CHANGED" | "PROVIDER_FAILED";
  readonly failureKind?: AiFailureKind;
  constructor(code: AiExecutionError["code"], failureKind?: AiFailureKind) { super(code); this.code = code; this.failureKind = failureKind; }
}

function firstModel(capabilities: unknown) {
  if (!capabilities || typeof capabilities !== "object" || !("models" in capabilities)) return "";
  const models = (capabilities as { models?: unknown }).models;
  return Array.isArray(models) && typeof models[0] === "string" ? models[0] : "";
}

let managedOnlineInFlight = 0;

export async function executePersonalAiRequest(db: PrismaClient, input: {
  userId: number;
  prompt: string;
  institutionId?: number;
  programId?: number;
  courseId?: number;
  fetcher?: typeof fetch;
  responseFormat?: "json";
  responseSchema?: Record<string, unknown>;
  maxOutputTokens?: number;
}) {
  if (!input.userId || !input.prompt.trim() || input.prompt.length > 200_000) throw new AiExecutionError("PROVIDER_FAILED", "USER_INPUT");
  const user = await db.user.findUnique({
    where: { id: input.userId },
    select: {
      defaultAiConnectionId: true,
      fallbackAiConnectionId: true,
      aiConnections: {
        where: { status: "AVAILABLE", secretId: { not: null }, providerDefinition: { enabled: true } },
        orderBy: { createdAt: "asc" },
        take: 1,
        select: { id: true },
      },
      accountMode: true,
      corporateInstitutionId: true,
      institutionMemberships: { where: { isActive: true, isArchived: false }, select: { institutionId: true } },
      activeContext: { select: { activeInstitutionId: true, activeInstitution: { select: { officialName: true } } } },
    },
  });
  if (!user) throw new AiExecutionError("NOT_CONFIGURED");
  const selectedConnectionId = user.defaultAiConnectionId ?? user.aiConnections[0]?.id ?? null;
  const activeInstitutionId = user.activeContext?.activeInstitutionId;
  if (input.institutionId !== undefined && activeInstitutionId !== input.institutionId) throw new AiExecutionError("CONTEXT_CHANGED");
  if (activeInstitutionId && !(user.accountMode === "CORPORATE" && user.corporateInstitutionId === activeInstitutionId) && !user.institutionMemberships.some((membership) => membership.institutionId === activeInstitutionId)) throw new AiExecutionError("CONTEXT_CHANGED");
  if (input.programId && activeInstitutionId) {
    try { await authorizeInstitutionalAction(input.userId, "curricular.read", { institutionId: activeInstitutionId, programId: input.programId, courseId: input.courseId }); }
    catch { throw new AiExecutionError("CONTEXT_CHANGED"); }
  }

  const institutionName = user.activeContext?.activeInstitution.officialName;
  const contextualPrompt = institutionName
    ? `Contexto institucional activo del usuario: ${institutionName}. Limita cualquier respuesta a este contexto y no mezcles instituciones.\n\n${input.prompt}`
    : input.prompt;

  const tryManagedOrLocalFallback = async (fallbackReason: string) => {
    let lastFailure: AiFailureKind = "TECHNICAL";
    let attempted = false;
    const managedDefinition = await db.aiProviderDefinition.findUnique({ where: { kind: AiProviderKind.RATIO_MANAGED }, select: { enabled: true } });
    const managedConfig = ratioManagedOnlineConfig();
    const managedAdapter = managedDefinition?.enabled && managedConfig.configured ? createRatioManagedOnlineAdapter() : null;
    if (managedAdapter) {
      attempted = true;
      if (managedOnlineInFlight >= managedConfig.maxConcurrent) {
        lastFailure = "QUOTA";
        await db.auditEvent.create({ data: { actorId: input.userId, action: "AI_REQUEST_FAILED", resourceType: "AiProviderDefinition", resourceId: AiProviderKind.RATIO_MANAGED, result: "ERROR", changes: { provider: AiProviderKind.RATIO_MANAGED, failure: "QUOTA", fallbackReason, concurrencyLimit: managedConfig.maxConcurrent } } });
      } else {
        managedOnlineInFlight += 1;
        try {
          const response = await managedAdapter.complete(managedConfig.apiKey, managedConfig.model, contextualPrompt, input.fetcher, { responseFormat: input.responseFormat, responseSchema: input.responseSchema, maxOutputTokens: input.maxOutputTokens });
          await db.auditEvent.create({ data: { actorId: input.userId, action: "AI_REQUEST_COMPLETED", resourceType: "AiProviderDefinition", resourceId: AiProviderKind.RATIO_MANAGED, result: "SUCCESS", changes: { provider: AiProviderKind.RATIO_MANAGED, usedFallback: true, fallbackReason, institutionScoped: Boolean(activeInstitutionId), model: managedConfig.model } } });
          return { response, kind: AiProviderKind.RATIO_MANAGED, usedFallback: true };
        } catch (error) {
          lastFailure = error instanceof AiProviderError ? error.kind : "TECHNICAL";
          await db.auditEvent.create({ data: { actorId: input.userId, action: "AI_REQUEST_FAILED", resourceType: "AiProviderDefinition", resourceId: AiProviderKind.RATIO_MANAGED, result: "ERROR", changes: { provider: AiProviderKind.RATIO_MANAGED, failure: lastFailure, fallbackReason } } });
        } finally {
          managedOnlineInFlight -= 1;
        }
      }
    }

    const adapter = createOllamaLocalAdapter();
    if (adapter) {
      attempted = true;
      try {
        const local = ollamaLocalConfig();
        const response = await adapter.complete(local.baseUrl, local.model, contextualPrompt, input.fetcher, { responseFormat: input.responseFormat, responseSchema: input.responseSchema, maxOutputTokens: input.maxOutputTokens });
        await db.auditEvent.create({ data: { actorId: input.userId, action: "AI_REQUEST_COMPLETED", resourceType: "AiProviderDefinition", resourceId: AiProviderKind.OLLAMA_LOCAL, result: "SUCCESS", changes: { provider: AiProviderKind.OLLAMA_LOCAL, usedFallback: true, fallbackReason, institutionScoped: Boolean(activeInstitutionId) } } });
        return { response, kind: AiProviderKind.OLLAMA_LOCAL, usedFallback: true };
      } catch (error) {
        lastFailure = error instanceof AiProviderError ? error.kind : "TECHNICAL";
        await db.auditEvent.create({ data: { actorId: input.userId, action: "AI_REQUEST_FAILED", resourceType: "AiProviderDefinition", resourceId: AiProviderKind.OLLAMA_LOCAL, result: "ERROR", changes: { provider: AiProviderKind.OLLAMA_LOCAL, failure: lastFailure, fallbackReason } } });
      }
    }
    if (!attempted) throw new AiExecutionError("NOT_CONFIGURED");
    throw new AiExecutionError("PROVIDER_FAILED", lastFailure);
  };

  if (!selectedConnectionId) {
    return tryManagedOrLocalFallback("NO_PERSONAL_PROVIDER");
  }

  const repo = new UserAiConnectionRepository(db as never);
  const primary = await repo.getExecutionMaterial(input.userId, selectedConnectionId);
  const store = secretStoreFromEnvironment();

  const call = async (connection: typeof primary) => {
    const kind = connection.providerDefinition.kind as AiProviderKind;
    const adapter = kind === AiProviderKind.MICROSOFT_COPILOT
      ? copilotPreviewIsEnabled() ? createCopilotChatPreviewAdapter() : null
      : kind === AiProviderKind.OLLAMA_LOCAL ? createOllamaLocalAdapter() : createApiKeyAdapter(kind);
    const secret = connection.secret;
    if (!adapter || (kind !== AiProviderKind.OLLAMA_LOCAL && !secret)) throw new AiProviderError("AUTH_EXPIRED");
    if (kind === AiProviderKind.OLLAMA_LOCAL) {
      const local = ollamaLocalConfig();
      const model = firstModel(connection.capabilities) || local.model;
      const response = await adapter.complete(local.baseUrl, model, contextualPrompt, input.fetcher, { responseFormat: input.responseFormat, responseSchema: input.responseSchema, maxOutputTokens: input.maxOutputTokens });
      return { response, kind };
    }
    let apiKey = store.decrypt(secret!, { ownerId: String(connection.userId), purpose: secret!.purpose });
    const model = firstModel(connection.capabilities);
    if (!model) throw new AiProviderError("VALIDATION");
    if (kind === AiProviderKind.MICROSOFT_COPILOT) {
      const tokens = parseCopilotTokenBundle(apiKey);
      if (tokens.expiresAt <= Date.now() + 60_000) {
        const renewed = await refreshCopilotToken(tokens.refreshToken, { fetcher: input.fetcher });
        const encrypted = store.encrypt(JSON.stringify(renewed), { ownerId: String(connection.userId), purpose: secret!.purpose });
        const bytes = (value: Uint8Array) => { const copy = new Uint8Array(value.byteLength); copy.set(value); return copy; };
        await db.$transaction(async (tx) => {
          await tx.secretEnvelope.update({ where: { id: secret!.id }, data: { keyVersion: encrypted.keyVersion, ciphertext: bytes(encrypted.ciphertext), iv: bytes(encrypted.iv), authTag: bytes(encrypted.authTag) } });
          await tx.userAiConnection.updateMany({ where: { id: connection.id, userId: input.userId, status: "AVAILABLE" }, data: { expiresAt: new Date(renewed.expiresAt) } });
          await tx.auditEvent.create({ data: { actorId: input.userId, action: "AI_CONNECTION_TOKEN_RENEWED", resourceType: "UserAiConnection", resourceId: String(connection.id), result: "SUCCESS", changes: { provider: AiProviderKind.MICROSOFT_COPILOT, authMethod: "OAUTH_DELEGATED", preview: true } } });
        });
        apiKey = renewed.accessToken;
      } else apiKey = tokens.accessToken;
    }
    const response = await adapter.complete(apiKey, model, contextualPrompt, input.fetcher);
    return { response, kind };
  };

  let primaryFailure: AiProviderError | undefined;
  try {
    const result = await call(primary);
    await db.auditEvent.create({ data: { actorId: input.userId, action: "AI_REQUEST_COMPLETED", resourceType: "UserAiConnection", resourceId: String(primary.id), result: "SUCCESS", changes: { provider: result.kind, usedFallback: false, institutionScoped: Boolean(user.activeContext?.activeInstitutionId) } } });
    return { ...result, usedFallback: false };
  } catch (error) {
    if (!(error instanceof AiProviderError)) throw error;
    primaryFailure = error;
    if (error.kind === "AUTH_EXPIRED") await repo.updateStatusOwned(input.userId, primary.id, "EXPIRED");
  }

  if (!primaryFailure || !canUseFallback(primaryFailure.kind)) {
    await db.auditEvent.create({ data: { actorId: input.userId, action: "AI_REQUEST_FAILED", resourceType: "UserAiConnection", resourceId: String(primary.id), result: "ERROR", changes: { provider: primary.providerDefinition.kind, failure: primaryFailure.kind, fallbackAttempted: false } } });
    throw new AiExecutionError("PROVIDER_FAILED", primaryFailure.kind);
  }

  if (user.fallbackAiConnectionId) {
    const fallback = await repo.getExecutionMaterial(input.userId, user.fallbackAiConnectionId);
    try {
      const result = await call(fallback);
      await db.auditEvent.create({ data: { actorId: input.userId, action: "AI_REQUEST_COMPLETED", resourceType: "UserAiConnection", resourceId: String(fallback.id), result: "SUCCESS", changes: { provider: result.kind, usedFallback: true, primaryFailure: primaryFailure.kind, institutionScoped: Boolean(user.activeContext?.activeInstitutionId) } } });
      return { ...result, usedFallback: true };
    } catch (error) {
      const kind = error instanceof AiProviderError ? error.kind : "TECHNICAL";
      if (error instanceof AiProviderError && error.kind === "AUTH_EXPIRED") await repo.updateStatusOwned(input.userId, fallback.id, "EXPIRED");
      await db.auditEvent.create({ data: { actorId: input.userId, action: "AI_REQUEST_FAILED", resourceType: "UserAiConnection", resourceId: String(fallback.id), result: "ERROR", changes: { provider: fallback.providerDefinition.kind, failure: kind, usedFallback: true } } });
      if (!canUseFallback(kind)) throw new AiExecutionError("PROVIDER_FAILED", kind);
    }
  }
  return tryManagedOrLocalFallback("PERSONAL_PROVIDER_FAILED");
}
