import type { PrismaClient } from "../../generated/prisma/client.ts";

export class AiSelectionError extends Error {
  readonly code: "INVALID_CONNECTION" | "SAME_CONNECTION";
  constructor(code: AiSelectionError["code"]) { super(code); this.code = code; }
}

export async function updateAiSelection(db: PrismaClient, input: { userId: number; defaultConnectionId: number | null; fallbackConnectionId: number | null }) {
  if (input.defaultConnectionId && input.defaultConnectionId === input.fallbackConnectionId) throw new AiSelectionError("SAME_CONNECTION");
  await db.$transaction(async (tx) => {
    const ids = [input.defaultConnectionId, input.fallbackConnectionId].filter((id): id is number => Boolean(id));
    const connections = ids.length ? await tx.userAiConnection.findMany({
      where: { id: { in: ids }, userId: input.userId, status: "AVAILABLE", secretId: { not: null }, providerDefinition: { enabled: true } },
      select: { id: true },
    }) : [];
    if (connections.length !== ids.length) throw new AiSelectionError("INVALID_CONNECTION");
    await tx.user.update({ where: { id: input.userId }, data: { defaultAiConnectionId: null, fallbackAiConnectionId: null } });
    await tx.user.update({ where: { id: input.userId }, data: { defaultAiConnectionId: input.defaultConnectionId, fallbackAiConnectionId: input.fallbackConnectionId } });
    await tx.auditEvent.create({ data: { actorId: input.userId, action: "AI_SELECTION_UPDATED", resourceType: "User", resourceId: String(input.userId), result: "SUCCESS", changes: { defaultSelected: Boolean(input.defaultConnectionId), fallbackSelected: Boolean(input.fallbackConnectionId) } } });
  });
}
