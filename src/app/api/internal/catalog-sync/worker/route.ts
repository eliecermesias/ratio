import { NextRequest, NextResponse } from "next/server";
import { processNextQueuedCatalogSynchronization } from "@/lib/catalog/sync";

export async function POST(request: NextRequest) {
  const expected = process.env.CATALOG_SYNC_TOKEN;
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!expected || !supplied || supplied !== expected) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const runId = await processNextQueuedCatalogSynchronization();
  return NextResponse.json({ ok: true, runId });
}
