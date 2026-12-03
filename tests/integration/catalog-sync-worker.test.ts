import "dotenv/config";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client.ts";
import { enqueueCatalogSynchronization, processNextQueuedCatalogSynchronization } from "../../src/lib/catalog/sync.ts";
import type { CatalogSource, CatalogSourceSnapshot } from "../../src/lib/catalog/source.ts";

const connectionString = process.env.DATABASE_URL;
const prisma = connectionString ? new PrismaClient({ adapter: new PrismaPg({ connectionString }) }) : undefined;
const suffix = String(Date.now()).slice(-10);
const institutionCode = `9${suffix}`;
const programCode = `8${suffix}`;
const sourceId = `worker-${suffix}`;
const base = JSON.parse(await readFile(new URL("../fixtures/catalog/v1/snapshot.json", import.meta.url), "utf8")) as CatalogSourceSnapshot;
const fixture: CatalogSourceSnapshot = {
  ...base,
  metadata: { ...base.metadata, source: sourceId, version: "worker-fixture" },
  institutions: base.institutions.map((item) => ({ ...item, sniesCode: institutionCode, sourceRecordId: `institution-${suffix}` })),
  programs: base.programs.map((item) => ({ ...item, institutionSniesCode: institutionCode, sniesCode: programCode, sourceRecordId: `program-${suffix}` })),
};
const catalogSource: CatalogSource = { id: sourceId, fetchSnapshot: async () => structuredClone(fixture) };

test("la sincronización manual se encola, se deduplica y el worker la recupera con staging durable", { skip: !prisma }, async (t) => {
  const db = prisma!;
  const [requester, secondAdmin] = await Promise.all([
    db.user.create({ data: { email: `worker-${suffix}@example.test` } }),
    db.user.create({ data: { email: `worker-second-${suffix}@example.test` } }),
  ]);
  let runId = 0;
  let recoveredRunId = 0;
  t.after(async () => {
    if (runId) {
      await db.auditEvent.deleteMany({ where: { OR: [{ resourceType: "CatalogSyncRun", resourceId: String(runId) }, { institution: { sniesCode: institutionCode } }] } });
      await db.catalogSyncRun.delete({ where: { id: runId } });
    }
    if (recoveredRunId) await db.catalogSyncRun.delete({ where: { id: recoveredRunId } });
    await db.catalogSyncLease.deleteMany({ where: { id: 1 } });
    await db.academicProgramCatalogEntry.deleteMany({ where: { institution: { sniesCode: institutionCode } } });
    await db.institution.deleteMany({ where: { sniesCode: institutionCode } });
    await db.user.deleteMany({ where: { id: { in: [requester.id, secondAdmin.id] } } });
    await db.$disconnect();
  });

  const queued = await enqueueCatalogSynchronization({ trigger: "MANUAL", requestedById: requester.id }, catalogSource);
  runId = queued.runId;
  const duplicate = await enqueueCatalogSynchronization({ trigger: "MANUAL", requestedById: secondAdmin.id }, catalogSource);
  assert.equal(queued.reused, false);
  assert.equal(duplicate.runId, runId);
  assert.equal(duplicate.reused, true);
  assert.equal((await db.catalogSyncRun.findUniqueOrThrow({ where: { id: runId } })).status, "QUEUED");

  assert.equal(await processNextQueuedCatalogSynchronization(catalogSource), runId);
  const [run, stagedCount] = await Promise.all([
    db.catalogSyncRun.findUniqueOrThrow({ where: { id: runId } }),
    db.catalogSyncStagedRow.count({ where: { syncRunId: runId } }),
  ]);
  assert.equal(run.status, "SUCCEEDED");
  assert.equal(run.stage, "COMPLETED");
  assert.equal(run.progressPercent, 100);
  assert.equal(run.processedItems, run.totalItems);
  assert.equal(stagedCount, fixture.institutions.length + fixture.programs.length);

  const staleAt = new Date(Date.now() - 10 * 60 * 1000);
  const abandoned = await db.catalogSyncRun.create({ data: {
    source: sourceId, trigger: "MANUAL", status: "RUNNING", stage: "DOWNLOADING",
    heartbeatAt: staleAt, startedAt: staleAt, safeMessage: "Ejecución interrumpida.",
  } });
  recoveredRunId = abandoned.id;
  await db.catalogSyncLease.upsert({
    where: { id: 1 }, create: { id: 1, ownerId: "worker-abandonado", acquiredAt: staleAt, heartbeatAt: staleAt },
    update: { ownerId: "worker-abandonado", acquiredAt: staleAt, heartbeatAt: staleAt },
  });
  assert.equal(await processNextQueuedCatalogSynchronization(catalogSource), abandoned.id);
  const recovered = await db.catalogSyncRun.findUniqueOrThrow({ where: { id: abandoned.id } });
  assert.equal(recovered.status, "SUCCEEDED");
  assert.equal(recovered.stage, "COMPLETED");
});
