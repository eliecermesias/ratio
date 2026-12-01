-- AlterTable
ALTER TABLE "user_programs" ADD COLUMN     "ends_at" TIMESTAMP(3),
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE INDEX "user_programs_user_institution_id_is_active_idx" ON "user_programs"("user_institution_id", "is_active");
