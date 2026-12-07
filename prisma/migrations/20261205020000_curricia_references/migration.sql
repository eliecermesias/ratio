CREATE TYPE "CurricularReferenceType" AS ENUM ('COMPETENCY', 'OA', 'RA', 'EVIDENCE', 'FRAMEWORK_CRITERION');

CREATE TABLE "curricular_references" (
  "Id" SERIAL NOT NULL,
  "Institution_Id" INTEGER NOT NULL,
  "AcademicProgramCatalogEntry_Id" INTEGER NOT NULL,
  "type" "CurricularReferenceType" NOT NULL,
  "code" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "framework_code" TEXT,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "curricular_references_pkey" PRIMARY KEY ("Id")
);
CREATE UNIQUE INDEX "curricular_references_program_type_code_key" ON "curricular_references"("AcademicProgramCatalogEntry_Id", "type", "code");
CREATE INDEX "curricular_references_scope_idx" ON "curricular_references"("Institution_Id", "AcademicProgramCatalogEntry_Id", "type", "is_active");
ALTER TABLE "curricular_references" ADD CONSTRAINT "curricular_references_institution_fk" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "curricular_references" ADD CONSTRAINT "curricular_references_program_fk" FOREIGN KEY ("AcademicProgramCatalogEntry_Id") REFERENCES "academic_program_catalog"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "course_document_references" (
  "Id" SERIAL NOT NULL,
  "CourseCurricularDocument_Id" INTEGER NOT NULL,
  "CurricularReference_Id" INTEGER NOT NULL,
  "relation_label" TEXT,
  CONSTRAINT "course_document_references_pkey" PRIMARY KEY ("Id")
);
CREATE UNIQUE INDEX "course_document_references_document_reference_key" ON "course_document_references"("CourseCurricularDocument_Id", "CurricularReference_Id");
CREATE INDEX "course_document_references_reference_idx" ON "course_document_references"("CurricularReference_Id");
ALTER TABLE "course_document_references" ADD CONSTRAINT "course_document_references_document_fk" FOREIGN KEY ("CourseCurricularDocument_Id") REFERENCES "course_curricular_documents"("Id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "course_document_references" ADD CONSTRAINT "course_document_references_reference_fk" FOREIGN KEY ("CurricularReference_Id") REFERENCES "curricular_references"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
