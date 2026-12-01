ALTER TABLE "user_institutions"
ADD COLUMN "is_archived" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "user_programs"
ADD COLUMN "is_archived" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX "user_institutions_user_id_is_archived_idx"
ON "user_institutions"("user_id", "is_archived");

CREATE INDEX "user_programs_user_institution_id_is_archived_idx"
ON "user_programs"("user_institution_id", "is_archived");
