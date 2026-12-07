DROP INDEX "academic_course_catalog_Institution_Id_course_code_key";
ALTER TABLE "academic_course_catalog" ALTER COLUMN "course_code" DROP NOT NULL;
CREATE INDEX "academic_course_catalog_Institution_Id_course_code_idx" ON "academic_course_catalog"("Institution_Id", "course_code");
