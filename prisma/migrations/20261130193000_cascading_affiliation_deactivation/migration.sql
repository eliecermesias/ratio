ALTER TABLE "user_programs"
ADD COLUMN "disabled_by_institution" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX "user_programs_user_institution_id_disabled_by_institution_idx"
ON "user_programs"("user_institution_id", "disabled_by_institution");
