-- Keep account mode and its corporate institution link consistent.
ALTER TABLE "users"
ADD CONSTRAINT "users_account_mode_institution_check"
CHECK (
  ("account_mode" = 'INDIVIDUAL' AND "corporate_institution_id" IS NULL)
  OR
  ("account_mode" = 'CORPORATE' AND "corporate_institution_id" IS NOT NULL)
);
