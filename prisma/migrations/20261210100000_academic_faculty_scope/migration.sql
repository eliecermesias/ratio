CREATE TABLE "academic_faculties" (
  "Id" SERIAL NOT NULL,
  "Institution_Id" INTEGER NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "is_enabled" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "academic_faculties_pkey" PRIMARY KEY ("Id")
);

ALTER TABLE "academic_program_catalog"
  ADD COLUMN "AcademicFaculty_Id" INTEGER;

CREATE UNIQUE INDEX "academic_faculties_Institution_Id_code_key"
  ON "academic_faculties"("Institution_Id", "code");
CREATE INDEX "academic_faculties_Institution_Id_is_enabled_idx"
  ON "academic_faculties"("Institution_Id", "is_enabled");
CREATE INDEX "academic_program_catalog_AcademicFaculty_Id_idx"
  ON "academic_program_catalog"("AcademicFaculty_Id");

ALTER TABLE "academic_faculties"
  ADD CONSTRAINT "academic_faculties_Institution_Id_fkey"
  FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "academic_program_catalog"
  ADD CONSTRAINT "academic_program_catalog_AcademicFaculty_Id_fkey"
  FOREIGN KEY ("AcademicFaculty_Id") REFERENCES "academic_faculties"("Id") ON DELETE SET NULL ON UPDATE CASCADE;
