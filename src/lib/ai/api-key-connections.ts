import type { PrismaClient } from "../../generated/prisma/client.ts";
import type { AiProviderKind } from "../../generated/prisma/enums.ts";
import { createApiKeyAdapter } from "./provider-adapters.ts";
import { secretStoreFromEnvironment } from "../security/secret-store.ts";

export class AiConnectionSetupError extends Error {
  readonly code: "PROVIDER_UNAVAILABLE" | "METHOD_UNSUPPORTED" | "INVALID_KEY" | "CONNECTION_FAILED";
  constructor(code: AiConnectionSetupError["code"]) { super(code); this.code = code; }
}

function prismaBytes(value: Uint8Array): Uint8Array<ArrayBuffer> {
  const copy = new Uint8Array(value.byteLength);
  copy.set(value);
  return copy;
}

export async function connectPersonalApiKey(db: PrismaClient, input: { userId: number; kind: AiProviderKind; apiKey: string; fetcher?: typeof fetch }) {
  if (!input.userId || input.apiKey.trim().length < 8 || input.apiKey.length > 4096 || /[\r\n]/.test(input.apiKey)) throw new AiConnectionSetupError("INVALID_KEY");
  const definition = await db.aiProviderDefinition.findUnique({ where: { kind: input.kind } });
  if (!definition?.enabled) throw new AiConnectionSetupError("PROVIDER_UNAVAILABLE");
  if (!definition.supportedAuthMethods.includes("API_KEY")) throw new AiConnectionSetupError("METHOD_UNSUPPORTED");
  const adapter = createApiKeyAdapter(input.kind);
  if (!adapter) throw new AiConnectionSetupError("METHOD_UNSUPPORTED");
  let verified: Awaited<ReturnType<typeof adapter.verify>>;
  try { verified = await adapter.verify(input.apiKey, input.fetcher); }
  catch (error) { if (error instanceof Error && "kind" in error) throw new AiConnectionSetupError("CONNECTION_FAILED"); throw new AiConnectionSetupError("CONNECTION_FAILED"); }
  if (!verified.models.length) throw new AiConnectionSetupError("CONNECTION_FAILED");
  const purpose = `ai:${input.kind}`;
  const encrypted = secretStoreFromEnvironment().encrypt(input.apiKey.trim(), { ownerId: String(input.userId), purpose });
  await db.$transaction(async (tx) => {
    const previous = await tx.userAiConnection.findUnique({ where: { userId_providerDefinitionId: { userId: input.userId, providerDefinitionId: definition.id } }, select: { id: true, secretId: true } });
    const secret = await tx.secretEnvelope.create({ data: {
      ownerId: input.userId,
      purpose,
      ciphertext: prismaBytes(encrypted.ciphertext),
      iv: prismaBytes(encrypted.iv),
      authTag: prismaBytes(encrypted.authTag),
      keyVersion: encrypted.keyVersion,
    } });
    const now = new Date();
    const connection = await tx.userAiConnection.upsert({
      where: { userId_providerDefinitionId: { userId: input.userId, providerDefinitionId: definition.id } },
      create: { userId: input.userId, providerDefinitionId: definition.id, secretId: secret.id, authMethod: "API_KEY", status: "AVAILABLE", capabilities: { models: verified.models, provider: verified.capabilities }, verifiedAt: now },
      update: { secretId: secret.id, authMethod: "API_KEY", status: "AVAILABLE", capabilities: { models: verified.models, provider: verified.capabilities }, verifiedAt: now, expiresAt: null, revokedAt: null },
      select: { id: true },
    });
    if (previous?.secretId) await tx.secretEnvelope.deleteMany({ where: { id: previous.secretId, ownerId: input.userId } });
    await tx.user.updateMany({ where: { id: input.userId, defaultAiConnectionId: null }, data: { defaultAiConnectionId: connection.id } });
    await tx.auditEvent.create({ data: { actorId: input.userId, action: "AI_CONNECTION_CONNECTED", resourceType: "UserAiConnection", resourceId: String(connection.id), result: "SUCCESS", changes: { provider: input.kind, authMethod: "API_KEY", modelCount: verified.models.length } } });
  });
}

export async function revokePersonalAiConnection(db: PrismaClient, input: { userId: number; connectionId: number }) {
  await db.$transaction(async (tx) => {
    const connection = await tx.userAiConnection.findFirst({ where: { id: input.connectionId, userId: input.userId }, select: { id: true, secretId: true, providerDefinition: { select: { kind: true } } } });
    if (!connection) throw new AiConnectionSetupError("PROVIDER_UNAVAILABLE");
    await tx.userAiConnection.update({ where: { id: connection.id }, data: { status: "REVOKED", revokedAt: new Date(), secretId: null } });
    await tx.user.updateMany({ where: { id: input.userId, defaultAiConnectionId: connection.id }, data: { defaultAiConnectionId: null } });
    await tx.user.updateMany({ where: { id: input.userId, fallbackAiConnectionId: connection.id }, data: { fallbackAiConnectionId: null } });
    if (connection.secretId) await tx.secretEnvelope.deleteMany({ where: { id: connection.secretId, ownerId: input.userId } });
    await tx.auditEvent.create({ data: { actorId: input.userId, action: "AI_CONNECTION_REVOKED", resourceType: "UserAiConnection", resourceId: String(connection.id), result: "SUCCESS", changes: { provider: connection.providerDefinition.kind, secretRemoved: true } } });
  });
}
