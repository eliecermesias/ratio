import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { isSuperadmin } from "@/lib/catalog/access";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const userId = session?.user?.id ? Number(session.user.id) : null;
  if (!userId) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  if (!await isSuperadmin(userId)) return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  const run = await prisma.catalogSyncRun.findUnique({
    where: { id },
    select: { id: true, trigger: true, status: true, stage: true, progressPercent: true, processedItems: true, totalItems: true, heartbeatAt: true, startedAt: true, finishedAt: true, safeMessage: true, createdCount: true, updatedCount: true, unchangedCount: true, inconsistentCount: true, failedCount: true },
  });
  if (!run || run.trigger !== "MANUAL") return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  return NextResponse.json(run, { headers: { "Cache-Control": "no-store, max-age=0" } });
}
