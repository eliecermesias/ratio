-- El documento curricular pertenece al curso; el período queda solo como
-- dato histórico opcional para registros antiguos.
ALTER TABLE "course_curricular_documents"
  ALTER COLUMN "academic_period" DROP NOT NULL;

DROP INDEX IF EXISTS "course_curricular_documents_course_period_idx";
CREATE INDEX IF NOT EXISTS "course_curricular_documents_course_idx"
  ON "course_curricular_documents"("AcademicCourseCatalog_Id");
