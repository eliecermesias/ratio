-- AlterTable
ALTER TABLE "catalog_sync_runs" ADD COLUMN     "institution_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "program_count" INTEGER NOT NULL DEFAULT 0;
