import type { AiProviderKind } from "../../generated/prisma/enums.ts";
import { copilotPreviewIsEnabled } from "./copilot-chat-preview.ts";

type ProviderDatabase = {
  aiProviderDefinition: {
    findUnique(args: unknown): Promise<{ kind: AiProviderKind; capabilities: unknown } | null>;
    update(args: unknown): Promise<unknown>;
  };
  auditEvent: { create(args: unknown): Promise<unknown> };
};

export class ProviderAdminError extends Error {
  readonly code: "AUTH_REQUIRED" | "PROVIDER_NOT_FOUND" | "ADAPTER_UNAVAILABLE";
  constructor(code: "AUTH_REQUIRED" | "PROVIDER_NOT_FOUND" | "ADAPTER_UNAVAILABLE") { super(code); this.code = code; }
}

export async function setAiProviderEnabled(db: ProviderDatabase, actorId: number, kind: AiProviderKind, enabled: boolean) {
  if (!actorId) throw new ProviderAdminError("AUTH_REQUIRED");
  const provider = await db.aiProviderDefinition.findUnique({ where: { kind }, select: { kind: true, capabilities: true } });
  if (!provider) throw new ProviderAdminError("PROVIDER_NOT_FOUND");
  const implemented = Boolean(provider.capabilities && typeof provider.capabilities === "object" && "implemented" in provider.capabilities && provider.capabilities.implemented === true);
  if (enabled && kind === "MICROSOFT_COPILOT" && !copilotPreviewIsEnabled()) throw new ProviderAdminError("ADAPTER_UNAVAILABLE");
  if (enabled && !implemented) throw new ProviderAdminError("ADAPTER_UNAVAILABLE");
  await db.aiProviderDefinition.update({ where: { kind }, data: { enabled } });
  await db.auditEvent.create({ data: { actorId, action: "AI_PROVIDER_AVAILABILITY_CHANGED", resourceType: "AiProviderDefinition", resourceId: kind, result: "SUCCESS", changes: { enabled } } });
}
