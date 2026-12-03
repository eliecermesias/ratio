import type { PrismaClient } from "../../generated/prisma/client.ts";
import { AiProviderKind } from "../../generated/prisma/enums.ts";
import type { CopilotTokenBundle } from "./copilot-chat-preview.ts";
import { COPILOT_PREVIEW_SCOPES, copilotPreviewIsEnabled, CopilotPreviewError, createCopilotChatPreviewAdapter } from "./copilot-chat-preview.ts";
import { secretStoreFromEnvironment } from "../security/secret-store.ts";

const PURPOSE = "ai:MICROSOFT_COPILOT";
function prismaBytes(value: Uint8Array): Uint8Array<ArrayBuffer> { const copy = new Uint8Array(value.byteLength); copy.set(value); return copy; }

export class CopilotConnectionError extends Error {
  readonly code: "PROVIDER_UNAVAILABLE";
  constructor() { super("PROVIDER_UNAVAILABLE"); this.code = "PROVIDER_UNAVAILABLE"; }
}

export async function connectPersonalCopilotPreview(db: PrismaClient, input: {
  userId: number; tokens: CopilotTokenBundle; scope: string; fetcher?: typeof fetch;
}) {
  if (!copilotPreviewIsEnabled()) throw new CopilotPreviewError("PREVIEW_DISABLED");
  const definition = await db.aiProviderDefinition.findUnique({ where: { kind: AiProviderKind.MICROSOFT_COPILOT } });
  if (!definition?.enabled) throw new CopilotConnectionError();
  const verified = await createCopilotChatPreviewAdapter().verify(input.tokens.accessToken, input.fetcher);
  const encrypted = secretStoreFromEnvironment().encrypt(JSON.stringify(input.tokens), { ownerId: String(input.userId), purpose: PURPOSE });
  await db.$transaction(async (tx) => {
    const previous = await tx.userAiConnection.findUnique({ where: { userId_providerDefinitionId: { userId: input.userId, providerDefinitionId: definition.id } }, select: { id: true, secretId: true } });
    const secret = await tx.secretEnvelope.create({ data: { ownerId: input.userId, purpose: PURPOSE, keyVersion: encrypted.keyVersion, ciphertext: prismaBytes(encrypted.ciphertext), iv: prismaBytes(encrypted.iv), authTag: prismaBytes(encrypted.authTag) } });
    const connection = await tx.userAiConnection.upsert({
      where: { userId_providerDefinitionId: { userId: input.userId, providerDefinitionId: definition.id } },
      create: { userId: input.userId, providerDefinitionId: definition.id, authMethod: "OAUTH_DELEGATED", status: "AVAILABLE", secretId: secret.id, remoteAccountLabel: null, scopes: [...COPILOT_PREVIEW_SCOPES], capabilities: { models: verified.models, provider: verified.capabilities, preview: true }, verifiedAt: new Date(), expiresAt: new Date(input.tokens.expiresAt) },
      update: { authMethod: "OAUTH_DELEGATED", status: "AVAILABLE", secretId: secret.id, remoteAccountLabel: null, scopes: [...COPILOT_PREVIEW_SCOPES], capabilities: { models: verified.models, provider: verified.capabilities, preview: true }, verifiedAt: new Date(), expiresAt: new Date(input.tokens.expiresAt), revokedAt: null },
      select: { id: true },
    });
    if (previous?.secretId) await tx.secretEnvelope.deleteMany({ where: { id: previous.secretId, ownerId: input.userId } });
    await tx.auditEvent.create({ data: { actorId: input.userId, action: "AI_CONNECTION_CONNECTED", resourceType: "UserAiConnection", resourceId: String(connection.id), result: "SUCCESS", changes: { provider: AiProviderKind.MICROSOFT_COPILOT, authMethod: "OAUTH_DELEGATED", preview: true, scopeCount: input.scope ? input.scope.split(" ").length : COPILOT_PREVIEW_SCOPES.length } } });
  });
}
