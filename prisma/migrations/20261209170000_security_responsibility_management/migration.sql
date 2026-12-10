-- Allow institutional responsibilities to use custom normalized codes while
-- preserving the canonical values and all existing relationships.
ALTER TABLE "institutional_responsibilities"
  ADD COLUMN "is_active" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE "institutional_responsibilities"
  ALTER COLUMN "code" TYPE TEXT USING "code"::text;

CREATE INDEX "institutional_responsibilities_is_active_idx"
  ON "institutional_responsibilities"("is_active", "name");

-- Backfill the normalized permission relation from the legacy array without
-- duplicating existing links. This is idempotent and safe on re-deploy.
INSERT INTO "responsibility_permissions" ("InstitutionalResponsibility_Id", "Permission_Id")
SELECT responsibility."Id", permission."Id"
FROM "institutional_responsibilities" responsibility
JOIN LATERAL unnest(responsibility."permissions") AS legacy(code) ON true
JOIN "permissions" permission ON permission."code" = legacy.code
ON CONFLICT ("InstitutionalResponsibility_Id", "Permission_Id") DO NOTHING;
