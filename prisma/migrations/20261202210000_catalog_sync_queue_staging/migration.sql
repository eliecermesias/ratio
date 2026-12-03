-- CreateEnum
CREATE TYPE "CatalogSyncResourceType" AS ENUM ('INSTITUTION', 'PROGRAM');

-- AlterEnum
ALTER TYPE "CatalogSyncStage" ADD VALUE 'COMPARING';

-- AlterEnum
ALTER TYPE "CatalogSyncStatus" ADD VALUE 'QUEUED';

-- AlterTable
ALTER TABLE "catalog_sync_runs" ALTER COLUMN "status" SET DEFAULT 'QUEUED';

-- CreateTable
CREATE TABLE "catalog_sync_staged_rows" (
    "id" TEXT NOT NULL,
    "sync_run_id" TEXT NOT NULL,
    "resource_type" "CatalogSyncResourceType" NOT NULL,
    "external_key" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "catalog_sync_staged_rows_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "catalog_sync_staged_rows_sync_run_id_resource_type_idx" ON "catalog_sync_staged_rows"("sync_run_id", "resource_type");

-- CreateIndex
CREATE UNIQUE INDEX "catalog_sync_staged_rows_sync_run_id_resource_type_external_key" ON "catalog_sync_staged_rows"("sync_run_id", "resource_type", "external_key");

-- AddForeignKey
ALTER TABLE "catalog_sync_staged_rows" ADD CONSTRAINT "catalog_sync_staged_rows_sync_run_id_fkey" FOREIGN KEY ("sync_run_id") REFERENCES "catalog_sync_runs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
