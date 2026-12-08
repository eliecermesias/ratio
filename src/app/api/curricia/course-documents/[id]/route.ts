import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { requireProgramScope } from "@/lib/curricia/access";

const contentTypes: Record<string, string> = { ".pdf": "application/pdf", ".doc": "application/msword", ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ".xls": "application/vnd.ms-excel", ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" };

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return new NextResponse("No autorizado", { status: 401 });
  const attachmentId = Number((await params).id);
  if (!Number.isInteger(attachmentId) || attachmentId < 1) return new NextResponse("Documento inválido", { status: 400 });
  const attachment = await prisma.courseDocumentAttachment.findUnique({ where: { id: attachmentId }, select: { courseId: true, storagePath: true, pdfPath: true, mimeType: true, originalName: true, course: { select: { programs: { select: { programId: true } } } } } });
  if (!attachment) return new NextResponse("Documento no encontrado", { status: 404 });
  let authorized = false;
  for (const relation of attachment.course.programs) {
    try { await requireProgramScope(Number(session.user.id), relation.programId, "curricular.read_assigned", attachment.courseId); authorized = true; break; } catch { /* prueba el siguiente programa asociado */ }
  }
  if (!authorized) return new NextResponse("No autorizado", { status: 403 });
  const relativePath = attachment.pdfPath ?? attachment.storagePath;
  try {
    const data = await readFile(path.join(process.cwd(), relativePath));
    const extension = path.extname(relativePath).toLowerCase();
    return new NextResponse(data, { headers: { "Content-Type": attachment.pdfPath ? "application/pdf" : contentTypes[extension] ?? attachment.mimeType, "Content-Disposition": `inline; filename="${encodeURIComponent(attachment.originalName)}"`, "Cache-Control": "private, max-age=60" } });
  } catch {
    return new NextResponse("Archivo no disponible", { status: 404 });
  }
}
