-- Completa relaciones opcionales que ya están declaradas en Prisma.
-- La migración es aditiva para no alterar datos existentes.
ALTER TABLE "planeaia_material_suggestions"
  ADD COLUMN "academicProgramCatalogEntryId" INTEGER;

ALTER TABLE "responsibility_assignments"
  ADD COLUMN "academicProgramCatalogEntryId" INTEGER;

ALTER TABLE "planeaia_material_suggestions"
  ADD CONSTRAINT "planeaia_material_suggestions_academicProgramCatalogEntryId_fkey"
  FOREIGN KEY ("academicProgramCatalogEntryId")
  REFERENCES "academic_program_catalog"("Id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "responsibility_assignments"
  ADD CONSTRAINT "responsibility_assignments_academicProgramCatalogEntryId_fkey"
  FOREIGN KEY ("academicProgramCatalogEntryId")
  REFERENCES "academic_program_catalog"("Id")
  ON DELETE SET NULL ON UPDATE CASCADE;
