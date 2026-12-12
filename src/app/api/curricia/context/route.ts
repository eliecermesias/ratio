import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCurriciaUser } from "@/lib/curricia/access";
import { getCurriciaContext } from "@/lib/curricia/context";

export async function GET(request: Request) {
  try {
    const userId = await requireCurriciaUser();
    const url = new URL(request.url);
    const programId = Number(url.searchParams.get("programId"));
    const courseId = Number(url.searchParams.get("courseId"));
    if (!programId) return NextResponse.json({ error: "programId es obligatorio." }, { status: 400 });
    if (!courseId) return NextResponse.json({ error: "courseId es obligatorio." }, { status: 400 });
    const context = await getCurriciaContext(userId, programId, courseId);
    await prisma.auditEvent.create({ data: { actorId: userId, institutionId: context.institutionId, action: "CURRICIA_CONTEXT_READ", resourceType: "CurriculumMap", resourceId: String(programId), result: "SUCCESS", changes: { courseId } } });
    return NextResponse.json(context);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "No autorizado." }, { status: 403 });
  }
}
