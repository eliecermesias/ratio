import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { authorizeInstitutionalAction } from "@/lib/institutional-authorization";
import { prisma } from "@/lib/prisma";
import { assertPlaneaIAAuditChangesSafe } from "@/lib/planeaia/audit-policy";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const actorId = session?.user?.id ? Number(session.user.id) : 0;
  if (!actorId) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const documentId = Number((await params).id);
  if (!Number.isInteger(documentId) || documentId <= 0) return NextResponse.json({ error: "Documento inválido" }, { status: 400 });
  const document = await prisma.planeaIAGeneratedDocument.findUnique({ where: { id: documentId }, select: { id: true, institutionId: true, requestId: true, documentType: true, format: true, version: true, recipientSnapshot: true, content: true, createdAt: true } });
  if (!document) return NextResponse.json({ error: "Documento no encontrado" }, { status: 404 });
  try { await authorizeInstitutionalAction(actorId, "curricular.read", { institutionId: document.institutionId }); } catch { return NextResponse.json({ error: "No autorizado" }, { status: 403 }); }
  const changes = { requestId: document.requestId, documentType: document.documentType, version: document.version, download: true };
  assertPlaneaIAAuditChangesSafe(changes);
  await prisma.auditEvent.create({ data: { actorId, institutionId: document.institutionId, action: "PLANEAIA_DOCUMENT_DOWNLOADED", resourceType: "PlaneaIAGeneratedDocument", resourceId: String(document.id), result: "SUCCESS", changes } });
  const body = JSON.stringify({ id: document.id, requestId: document.requestId, documentType: document.documentType, format: document.format, version: document.version, recipient: document.recipientSnapshot, content: document.content, createdAt: document.createdAt.toISOString() }, null, 2);
  return new NextResponse(body, { headers: { "Cache-Control": "private, no-store", "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="planeaia-solicitud-${document.requestId}-v${document.version}.json"`, "X-Content-Type-Options": "nosniff" } });
}
