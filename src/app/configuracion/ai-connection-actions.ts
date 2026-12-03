"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/catalog/access";
import { prisma } from "@/lib/prisma";
import { AiProviderKind } from "@/generated/prisma/enums";
import { AiConnectionSetupError, connectPersonalApiKey, revokePersonalAiConnection } from "@/lib/ai/api-key-connections";
import { AiSelectionError, updateAiSelection } from "@/lib/ai/selection";

export type AiConnectionActionState = { error?: string; ok?: string };

export async function connectAiApiKey(_state: AiConnectionActionState, formData: FormData): Promise<AiConnectionActionState> {
  const userId = await requireUser();
  const kind = String(formData.get("kind") ?? "");
  const apiKey = String(formData.get("apiKey") ?? "");
  if (!Object.values(AiProviderKind).includes(kind as AiProviderKind)) return { error: "invalidProvider" };
  try {
    await connectPersonalApiKey(prisma, { userId, kind: kind as AiProviderKind, apiKey });
    revalidatePath("/configuracion/servicios-ia");
    return { ok: "connected" };
  } catch (error) {
    if (error instanceof AiConnectionSetupError && error.code === "PROVIDER_UNAVAILABLE") return { error: "providerUnavailable" };
    if (error instanceof AiConnectionSetupError && error.code === "INVALID_KEY") return { error: "invalidKey" };
    return { error: "verifyFailed" };
  }
}

export async function revokeAiConnection(_state: AiConnectionActionState, formData: FormData): Promise<AiConnectionActionState> {
  const userId = await requireUser();
  const connectionId = Number(formData.get("connectionId"));
  if (!Number.isInteger(connectionId) || connectionId <= 0) return { error: "connectionFailed" };
  try { await revokePersonalAiConnection(prisma, { userId, connectionId }); } catch { return { error: "connectionFailed" }; }
  revalidatePath("/configuracion/servicios-ia");
  return { ok: "connectionRevoked" };
}

export async function saveAiSelection(_state: AiConnectionActionState, formData: FormData): Promise<AiConnectionActionState> {
  const userId = await requireUser();
  const rawDefaultId = String(formData.get("defaultConnectionId") ?? "");
  const rawFallbackId = String(formData.get("fallbackConnectionId") ?? "");
  const defaultConnectionId = rawDefaultId ? Number(rawDefaultId) : null;
  const fallbackConnectionId = rawFallbackId ? Number(rawFallbackId) : null;
  if ([defaultConnectionId, fallbackConnectionId].some((id) => id !== null && (!Number.isInteger(id) || id <= 0))) return { error: "selectionFailed" };
  try {
    await updateAiSelection(prisma, { userId, defaultConnectionId, fallbackConnectionId });
    revalidatePath("/configuracion/servicios-ia");
    return { ok: "selectionSaved" };
  } catch (error) {
    if (error instanceof AiSelectionError && error.code === "SAME_CONNECTION") return { error: "sameSelection" };
    return { error: "selectionFailed" };
  }
}
