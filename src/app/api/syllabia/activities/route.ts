import { NextResponse } from "next/server";
import { requireCurriciaUser } from "@/lib/curricia/access";
import { deleteSyllabiaActivity, listSyllabiaActivities, saveSyllabiaActivity, updateSyllabiaActivity } from "@/lib/syllabia/academic-configuration";

function record(value: unknown) { return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {}; }
function number(value: unknown) { const result = Number(value); return Number.isInteger(result) && result > 0 ? result : 0; }
function input(body: Record<string, unknown>) { return { activityTypeId: number(body.activityTypeId), name: String(body.name ?? ""), description: typeof body.description === "string" ? body.description : null, modality: typeof body.modality === "string" ? body.modality : null, dedicationMinutes: body.dedicationMinutes === null || body.dedicationMinutes === undefined ? null : Number(body.dedicationMinutes), position: Number(body.position ?? 0), referenceIds: Array.isArray(body.referenceIds) ? body.referenceIds.map(number).filter(Boolean) : [] }; }

export async function GET(request: Request) {
  try {
    const userId = await requireCurriciaUser();
    const definitionId = number(new URL(request.url).searchParams.get("definitionId"));
    if (!definitionId) return NextResponse.json({ error: "definitionId es obligatorio." }, { status: 400 });
    return NextResponse.json({ activities: await listSyllabiaActivities(userId, definitionId) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "No autorizado." }, { status: 403 }); }
}

export async function POST(request: Request) {
  try {
    const userId = await requireCurriciaUser();
    const body = record(await request.json());
    const definitionId = number(body.definitionId);
    if (!definitionId) return NextResponse.json({ error: "definitionId es obligatorio." }, { status: 400 });
    return NextResponse.json(await saveSyllabiaActivity(userId, { definitionId, ...input(body) }), { status: 201 });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "No fue posible guardar la actividad." }, { status: 403 }); }
}

export async function PUT(request: Request) {
  try {
    const userId = await requireCurriciaUser();
    const body = record(await request.json());
    const activityId = number(body.activityId);
    if (!activityId) return NextResponse.json({ error: "activityId es obligatorio." }, { status: 400 });
    return NextResponse.json(await updateSyllabiaActivity(userId, activityId, input(body)));
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "No fue posible actualizar la actividad." }, { status: 403 }); }
}

export async function DELETE(request: Request) {
  try {
    const userId = await requireCurriciaUser();
    const activityId = number(new URL(request.url).searchParams.get("activityId"));
    if (!activityId) return NextResponse.json({ error: "activityId es obligatorio." }, { status: 400 });
    await deleteSyllabiaActivity(userId, activityId);
    return NextResponse.json({ ok: true });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "No fue posible eliminar la actividad." }, { status: 403 }); }
}
