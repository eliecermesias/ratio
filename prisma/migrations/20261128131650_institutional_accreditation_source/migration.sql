-- AlterEnum
ALTER TYPE "AccreditationRecordStatus" ADD VALUE 'INACTIVE';

-- AlterEnum
ALTER TYPE "AccreditationType" ADD VALUE 'INSTITUTIONAL';

-- AlterTable
ALTER TABLE "institutional_accreditations" ADD COLUMN     "source_hash" TEXT,
ADD COLUMN     "source_kind" "CatalogSourceKind" NOT NULL DEFAULT 'MANUAL_VERIFIED',
ADD COLUMN     "source_record_id" TEXT;
