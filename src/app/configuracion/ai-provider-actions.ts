"use server";

import { requireSuperadmin } from "@/lib/catalog/access";
import { prisma } from "@/lib/prisma";
import { AiProviderKind } from "@/generated/prisma/enums";
import { ProviderAdminError, setAiProviderEnabled } from "@/lib/ai/provider-admin";

export type AiProviderActionState = { error?: string; ok?: string };

export async function setAiProviderAvailability(_state: AiProviderActionState, formData: FormData): Promise<AiProviderActionState> {
  const actorId = await requireSuperadmin();
  const kind = String(formData.get("kind") ?? "");
  const value = String(formData.get("enabled") ?? "");
  if (!Object.values(AiProviderKind).includes(kind as AiProviderKind) || (value !== "true" && value !== "false")) return { error: "invalidRequest" };
  try {
    await setAiProviderEnabled(prisma, actorId, kind as AiProviderKind, value === "true");
    return { ok: "catalogUpdated" };
  } catch (error) {
    if (error instanceof ProviderAdminError && error.code === "ADAPTER_UNAVAILABLE") return { error: "adapterUnavailable" };
    return { error: "catalogUpdateFailed" };
  }
}
