-- AlterTable
ALTER TABLE "academic_program_catalog" ADD COLUMN     "correction_evidence" TEXT,
ADD COLUMN     "local_name_override" TEXT;

-- AlterTable
ALTER TABLE "institutions" ADD COLUMN     "correction_evidence" TEXT,
ADD COLUMN     "local_name_override" TEXT;
