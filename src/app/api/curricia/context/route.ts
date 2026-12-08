import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCurriciaUser, requireProgramScope } from "@/lib/curricia/access";

export async function GET(request: Request) {
  try {
    const userId = await requireCurriciaUser();
    const url = new URL(request.url);
    const programId = Number(url.searchParams.get("programId"));
    const courseId = Number(url.searchParams.get("courseId"));
    if (!programId) return NextResponse.json({ error: "programId es obligatorio." }, { status: 400 });
    const program = await requireProgramScope(userId, programId, "curricular.read_assigned", courseId || undefined);
    await prisma.auditEvent.create({ data: { actorId: userId, institutionId: program.institutionId, action: "CURRICIA_CONTEXT_READ", resourceType: "CurriculumMap", resourceId: String(programId), result: "SUCCESS", changes: { courseId: courseId || null } } });
    const map = await prisma.curriculumMap.findFirst({ where: { programId, institutionId: program.institutionId, status: "CURRENT" }, orderBy: { version: "desc" }, include: { terms: { orderBy: { number: "asc" } }, courses: { where: courseId ? { courseId } : undefined, include: { course: true, term: true, prerequisiteOf: { include: { dependentCourse: { include: { course: true } } } }, dependentOn: { include: { prerequisiteCourse: { include: { course: true } } } } } }, documents: { where: { status: "CURRENT", ...(courseId ? { courseId } : {}) }, include: { course: true, references: { include: { reference: true } } } } } });
    if (!map) return NextResponse.json({ error: "No hay una malla vigente autorizada." }, { status: 404 });
    return NextResponse.json({ contractVersion: "curricia-context.v1", institutionId: program.institutionId, programId, map: { id: map.id, version: map.version, terms: map.terms, courses: map.courses, documents: map.documents } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "No autorizado." }, { status: 403 });
  }
}
