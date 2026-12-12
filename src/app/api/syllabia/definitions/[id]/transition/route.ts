import { NextResponse } from "next/server";
import { requireCurriciaUser } from "@/lib/curricia/access";
import { transitionSyllabiaDefinition, type SyllabiaDefinitionStatus } from "@/lib/syllabia/definitions";

const statuses = new Set<SyllabiaDefinitionStatus>(["DRAFT", "IN_REVIEW", "APPROVED", "PUBLISHED"]);

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await requireCurriciaUser();
    const id = Number((await params).id);
    const body = await request.json() as { toStatus?: unknown; note?: unknown };
    const toStatus = body.toStatus;
    if (!Number.isInteger(id) || id < 1 || typeof toStatus !== "string" || !statuses.has(toStatus as SyllabiaDefinitionStatus)) return NextResponse.json({ error: "La transición solicitada no es válida." }, { status: 400 });
    const updated = await transitionSyllabiaDefinition(userId, id, toStatus as SyllabiaDefinitionStatus, typeof body.note === "string" ? body.note : undefined);
    return NextResponse.json({ id: updated.id, status: updated.status, version: updated.version });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "No fue posible cambiar el estado." }, { status: 403 });
  }
}
