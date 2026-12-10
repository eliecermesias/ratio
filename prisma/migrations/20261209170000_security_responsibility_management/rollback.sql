DROP INDEX IF EXISTS "institutional_responsibilities_is_active_idx";
ALTER TABLE "institutional_responsibilities" DROP COLUMN IF EXISTS "is_active";
ALTER TABLE "institutional_responsibilities"
  ALTER COLUMN "code" TYPE "ResponsibilityCode" USING "code"::"ResponsibilityCode";
