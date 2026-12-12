import { NextResponse } from "next/server";
import { requireCurriciaUser } from "@/lib/curricia/access";
import { createSyllabiaDefinition } from "@/lib/syllabia/definitions";

function record(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

export async function POST(request: Request) {
  let programId = 0;
  let courseId = 0;
  try {
    const userId = await requireCurriciaUser();
    const body = record(await request.json());
    programId = Number(body.programId);
    courseId = Number(body.courseId);
    if (!Number.isInteger(programId) || programId < 1) return NextResponse.json({ error: "programId es obligatorio." }, { status: 400 });
    if (!Number.isInteger(courseId) || courseId < 1) return NextResponse.json({ error: "courseId es obligatorio." }, { status: 400 });
    const definition = await createSyllabiaDefinition({ userId, programId, courseId, content: body.content, entryProfile: body.entryProfile, exitProfile: body.exitProfile, masteryCriteria: body.masteryCriteria });
    return NextResponse.json({ id: definition.id, status: definition.status, version: definition.version }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No fue posible crear la definición.";
    const sourceMissing = message.includes("No hay un documento curricular");
    const status = sourceMissing ? 409 : 403;
    console.error("[SyllabIA] No fue posible crear la definición", { programId, courseId, status, message });
    return NextResponse.json({ error: message }, { status });
  }
}
