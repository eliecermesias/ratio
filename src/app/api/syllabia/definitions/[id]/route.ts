import { NextResponse } from "next/server";
import { requireCurriciaUser } from "@/lib/curricia/access";
import { getSyllabiaDefinitionContract } from "@/lib/syllabia/definitions";
import { updateSyllabiaDefinitionForm } from "@/lib/syllabia/definitions";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await requireCurriciaUser();
    const id = Number((await params).id);
    if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "Definición inválida." }, { status: 400 });
    return NextResponse.json(await getSyllabiaDefinitionContract(userId, id), { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "No autorizado." }, { status: 403 });
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await requireCurriciaUser();
    const id = Number((await params).id);
    const body = await request.json() as { content?: unknown; entryProfile?: unknown; exitProfile?: unknown; masteryCriteria?: unknown };
    if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "Definición inválida." }, { status: 400 });
    if (body.content === undefined || body.entryProfile === undefined || body.exitProfile === undefined || body.masteryCriteria === undefined) return NextResponse.json({ error: "La definición requiere contenidos, perfiles y criterios de dominio." }, { status: 400 });
    await updateSyllabiaDefinitionForm(userId, id, { content: body.content as never, entryProfile: body.entryProfile as never, exitProfile: body.exitProfile as never, masteryCriteria: body.masteryCriteria as never });
    return NextResponse.json(await getSyllabiaDefinitionContract(userId, id));
  } catch (error) {
    const message = error instanceof Error ? error.message : "No fue posible guardar la definición.";
    console.error("[SyllabIA] No fue posible actualizar la definición", { definitionId: (await params).id, status: 403, message });
    return NextResponse.json({ error: message }, { status: 403 });
  }
}
