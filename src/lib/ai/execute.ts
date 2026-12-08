import type { PrismaClient } from "../../generated/prisma/client.ts";
import { AiProviderKind } from "../../generated/prisma/enums.ts";
import { UserAiConnectionRepository } from "./connections-repository.ts";
import { AiProviderError, canUseFallback, createApiKeyAdapter, type AiFailureKind } from "./provider-adapters.ts";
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

export async function executePersonalAiRequest(db: PrismaClient, input: {
  userId: number;
  prompt: string;
  institutionId?: number;
  programId?: number;
  courseId?: number;
  fetcher?: typeof fetch;
}) {
  if (!input.userId || !input.prompt.trim() || input.prompt.length > 200_000) throw new AiExecutionError("PROVIDER_FAILED", "USER_INPUT");
  const user = await db.user.findUnique({
    where: { id: input.userId },
    select: {
      defaultAiConnectionId: true,
      fallbackAiConnectionId: true,
      accountMode: true,
      corporateInstitutionId: true,
      institutionMemberships: { where: { isActive: true, isArchived: false }, select: { institutionId: true } },
      activeContext: { select: { activeInstitutionId: true, activeInstitution: { select: { officialName: true } } } },
    },
  });
  if (!user?.defaultAiConnectionId) throw new AiExecutionError("NOT_CONFIGURED");
  const activeInstitutionId = user.activeContext?.activeInstitutionId;
  if (input.institutionId !== undefined && activeInstitutionId !== input.institutionId) throw new AiExecutionError("CONTEXT_CHANGED");
  if (activeInstitutionId && !(user.accountMode === "CORPORATE" && user.corporateInstitutionId === activeInstitutionId) && !user.institutionMemberships.some((membership) => membership.institutionId === activeInstitutionId)) throw new AiExecutionError("CONTEXT_CHANGED");
  if (input.programId && activeInstitutionId) {
    try { await authorizeInstitutionalAction(input.userId, "curricular.read", { institutionId: activeInstitutionId, programId: input.programId, courseId: input.courseId }); }
    catch { throw new AiExecutionError("CONTEXT_CHANGED"); }
  }
  const repo = new UserAiConnectionRepository(db as never);
  const primary = await repo.getExecutionMaterial(input.userId, user.defaultAiConnectionId);
  const store = secretStoreFromEnvironment();

  const call = async (connection: typeof primary) => {
    const kind = connection.providerDefinition.kind as AiProviderKind;
    const adapter = kind === AiProviderKind.MICROSOFT_COPILOT
      ? copilotPreviewIsEnabled() ? createCopilotChatPreviewAdapter() : null
      : createApiKeyAdapter(kind);
    if (!adapter || !connection.secret) throw new AiProviderError("AUTH_EXPIRED");
    let apiKey = store.decrypt(connection.secret, { ownerId: String(connection.userId), purpose: connection.secret.purpose });
    const model = firstModel(connection.capabilities);
    if (!model) throw new AiProviderError("VALIDATION");
    const institutionName = user.activeContext?.activeInstitution.officialName;
    const contextualPrompt = institutionName
      ? `Contexto institucional activo del usuario: ${institutionName}. Limita cualquier respuesta a este contexto y no mezcles instituciones.\n\n${input.prompt}`
      : input.prompt;
    if (kind === AiProviderKind.MICROSOFT_COPILOT) {
      const tokens = parseCopilotTokenBundle(apiKey);
      if (tokens.expiresAt <= Date.now() + 60_000) {
        const renewed = await refreshCopilotToken(tokens.refreshToken, { fetcher: input.fetcher });
        const encrypted = store.encrypt(JSON.stringify(renewed), { ownerId: String(connection.userId), purpose: connection.secret.purpose });
        const bytes = (value: Uint8Array) => { const copy = new Uint8Array(value.byteLength); copy.set(value); return copy; };
        await db.$transaction(async (tx) => {
          await tx.secretEnvelope.update({ where: { id: connection.secret!.id }, data: { keyVersion: encrypted.keyVersion, ciphertext: bytes(encrypted.ciphertext), iv: bytes(encrypted.iv), authTag: bytes(encrypted.authTag) } });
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

  if (!user.fallbackAiConnectionId || !primaryFailure || !canUseFallback(primaryFailure.kind)) {
    await db.auditEvent.create({ data: { actorId: input.userId, action: "AI_REQUEST_FAILED", resourceType: "UserAiConnection", resourceId: String(primary.id), result: "ERROR", changes: { provider: primary.providerDefinition.kind, failure: primaryFailure.kind, fallbackAttempted: false } } });
    throw new AiExecutionError("PROVIDER_FAILED", primaryFailure.kind);
  }

  const fallback = await repo.getExecutionMaterial(input.userId, user.fallbackAiConnectionId);
  try {
    const result = await call(fallback);
    await db.auditEvent.create({ data: { actorId: input.userId, action: "AI_REQUEST_COMPLETED", resourceType: "UserAiConnection", resourceId: String(fallback.id), result: "SUCCESS", changes: { provider: result.kind, usedFallback: true, primaryFailure: primaryFailure.kind, institutionScoped: Boolean(user.activeContext?.activeInstitutionId) } } });
    return { ...result, usedFallback: true };
  } catch (error) {
    const kind = error instanceof AiProviderError ? error.kind : "TECHNICAL";
    if (error instanceof AiProviderError && error.kind === "AUTH_EXPIRED") await repo.updateStatusOwned(input.userId, fallback.id, "EXPIRED");
    await db.auditEvent.create({ data: { actorId: input.userId, action: "AI_REQUEST_FAILED", resourceType: "UserAiConnection", resourceId: String(fallback.id), result: "ERROR", changes: { provider: fallback.providerDefinition.kind, failure: kind, usedFallback: true } } });
    throw new AiExecutionError("PROVIDER_FAILED", kind);
  }
}
