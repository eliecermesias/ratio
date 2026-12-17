import { NextResponse } from "next/server";
import { requireCurriciaUser } from "@/lib/curricia/access";
import { requireInstitutionalProgramAction } from "@/lib/institutional-authorization";
import { personalizeSyllabiaActivityType } from "@/lib/syllabia/academic-configuration";

function record(value: unknown) { return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {}; }
function positiveInteger(value: unknown) { const result = Number(value); return Number.isInteger(result) && result > 0 ? result : 0; }

export async function POST(request: Request) {
  try {
    const userId = await requireCurriciaUser();
    const body = record(await request.json());
    const programId = positiveInteger(body.programId);
    const baseCode = typeof body.baseCode === "string" ? body.baseCode.trim() : "";
    const label = typeof body.label === "string" ? body.label.trim() : "";
    const category = typeof body.category === "string" ? body.category.trim() : null;
    const description = typeof body.description === "string" ? body.description.trim() : null;
    const mainCompetence = typeof body.mainCompetence === "string" ? body.mainCompetence.trim() : null;
    if (!programId || !baseCode || !label) return NextResponse.json({ error: "programId, baseCode y label son obligatorios." }, { status: 400 });
    const context = await requireInstitutionalProgramAction(userId, programId, "curricular.edit");
    return NextResponse.json(await personalizeSyllabiaActivityType(userId, { institutionId: context.institutionId, baseCode, label, category, description, mainCompetence }));
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "No fue posible guardar el tipo." }, { status: 403 }); }
}
