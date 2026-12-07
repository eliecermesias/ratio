CREATE TYPE "CurriculumMapStatus" AS ENUM ('DRAFT', 'IN_REVIEW', 'APPROVED', 'CURRENT', 'OBSOLETE', 'ARCHIVED');
CREATE TYPE "CurricularCourseType" AS ENUM ('REQUIRED', 'ELECTIVE', 'COMPLEMENTARY');
CREATE TYPE "CourseDocumentStatus" AS ENUM ('DRAFT', 'IN_REVIEW', 'APPROVED', 'CURRENT', 'OBSOLETE', 'ARCHIVED');

CREATE TABLE "program_curricular_configurations" (
  "Id" SERIAL NOT NULL,
  "AcademicProgramCatalogEntry_Id" INTEGER NOT NULL,
  "period_count" INTEGER NOT NULL DEFAULT 0,
  "period_label" TEXT NOT NULL DEFAULT 'Semestre',
  "period_duration_weeks" INTEGER,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  "Institution_Id" INTEGER,
  CONSTRAINT "program_curricular_configurations_pkey" PRIMARY KEY ("Id")
);
CREATE UNIQUE INDEX "program_curricular_configurations_AcademicProgramCatalogEntry_Id_key" ON "program_curricular_configurations"("AcademicProgramCatalogEntry_Id");
CREATE INDEX "program_curricular_configurations_Institution_Id_idx" ON "program_curricular_configurations"("Institution_Id");
ALTER TABLE "program_curricular_configurations" ADD CONSTRAINT "program_curricular_configurations_program_fk" FOREIGN KEY ("AcademicProgramCatalogEntry_Id") REFERENCES "academic_program_catalog"("Id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "program_curricular_configurations" ADD CONSTRAINT "program_curricular_configurations_institution_fk" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "academic_course_catalog" (
  "Id" SERIAL NOT NULL,
  "Institution_Id" INTEGER NOT NULL,
  "course_code" TEXT NOT NULL,
  "course_abbreviation" TEXT,
  "course_name" TEXT NOT NULL,
  "credits" INTEGER NOT NULL,
  "is_enabled" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "academic_course_catalog_pkey" PRIMARY KEY ("Id")
);
CREATE UNIQUE INDEX "academic_course_catalog_Institution_Id_course_code_key" ON "academic_course_catalog"("Institution_Id", "course_code");
CREATE INDEX "academic_course_catalog_Institution_Id_is_enabled_idx" ON "academic_course_catalog"("Institution_Id", "is_enabled");
ALTER TABLE "academic_course_catalog" ADD CONSTRAINT "academic_course_catalog_institution_fk" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "program_course_catalog_links" (
  "Id" SERIAL NOT NULL,
  "AcademicProgramCatalogEntry_Id" INTEGER NOT NULL,
  "AcademicCourseCatalog_Id" INTEGER NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "program_course_catalog_links_pkey" PRIMARY KEY ("Id")
);
CREATE UNIQUE INDEX "program_course_catalog_links_program_course_key" ON "program_course_catalog_links"("AcademicProgramCatalogEntry_Id", "AcademicCourseCatalog_Id");
CREATE INDEX "program_course_catalog_links_course_idx" ON "program_course_catalog_links"("AcademicCourseCatalog_Id");
ALTER TABLE "program_course_catalog_links" ADD CONSTRAINT "program_course_catalog_links_program_fk" FOREIGN KEY ("AcademicProgramCatalogEntry_Id") REFERENCES "academic_program_catalog"("Id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "program_course_catalog_links" ADD CONSTRAINT "program_course_catalog_links_course_fk" FOREIGN KEY ("AcademicCourseCatalog_Id") REFERENCES "academic_course_catalog"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "curriculum_maps" (
  "Id" SERIAL NOT NULL,
  "Institution_Id" INTEGER NOT NULL,
  "AcademicProgramCatalogEntry_Id" INTEGER NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1,
  "status" "CurriculumMapStatus" NOT NULL DEFAULT 'DRAFT',
  "title" TEXT NOT NULL DEFAULT 'Malla curricular',
  "snapshot" JSONB NOT NULL DEFAULT '{}',
  "CreatedBy_User_Id" INTEGER NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "curriculum_maps_pkey" PRIMARY KEY ("Id")
);
CREATE UNIQUE INDEX "curriculum_maps_program_version_key" ON "curriculum_maps"("AcademicProgramCatalogEntry_Id", "version");
CREATE INDEX "curriculum_maps_scope_status_idx" ON "curriculum_maps"("Institution_Id", "AcademicProgramCatalogEntry_Id", "status");
ALTER TABLE "curriculum_maps" ADD CONSTRAINT "curriculum_maps_institution_fk" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "curriculum_maps" ADD CONSTRAINT "curriculum_maps_program_fk" FOREIGN KEY ("AcademicProgramCatalogEntry_Id") REFERENCES "academic_program_catalog"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "curriculum_maps" ADD CONSTRAINT "curriculum_maps_created_by_fk" FOREIGN KEY ("CreatedBy_User_Id") REFERENCES "users"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "curriculum_map_terms" (
  "Id" SERIAL NOT NULL,
  "CurriculumMap_Id" INTEGER NOT NULL,
  "number" INTEGER NOT NULL,
  "label" TEXT NOT NULL,
  "duration_weeks" INTEGER,
  CONSTRAINT "curriculum_map_terms_pkey" PRIMARY KEY ("Id")
);
CREATE UNIQUE INDEX "curriculum_map_terms_map_number_key" ON "curriculum_map_terms"("CurriculumMap_Id", "number");
CREATE INDEX "curriculum_map_terms_map_number_idx" ON "curriculum_map_terms"("CurriculumMap_Id", "number");
ALTER TABLE "curriculum_map_terms" ADD CONSTRAINT "curriculum_map_terms_map_fk" FOREIGN KEY ("CurriculumMap_Id") REFERENCES "curriculum_maps"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "curriculum_map_courses" (
  "Id" SERIAL NOT NULL,
  "CurriculumMap_Id" INTEGER NOT NULL,
  "CurriculumMapTerm_Id" INTEGER NOT NULL,
  "AcademicCourseCatalog_Id" INTEGER NOT NULL,
  "type" "CurricularCourseType" NOT NULL DEFAULT 'REQUIRED',
  "area" TEXT,
  "position" INTEGER NOT NULL DEFAULT 0,
  "pos_x" DOUBLE PRECISION,
  "pos_y" DOUBLE PRECISION,
  CONSTRAINT "curriculum_map_courses_pkey" PRIMARY KEY ("Id")
);
CREATE UNIQUE INDEX "curriculum_map_courses_map_course_key" ON "curriculum_map_courses"("CurriculumMap_Id", "AcademicCourseCatalog_Id");
CREATE INDEX "curriculum_map_courses_term_position_idx" ON "curriculum_map_courses"("CurriculumMapTerm_Id", "position");
ALTER TABLE "curriculum_map_courses" ADD CONSTRAINT "curriculum_map_courses_map_fk" FOREIGN KEY ("CurriculumMap_Id") REFERENCES "curriculum_maps"("Id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "curriculum_map_courses" ADD CONSTRAINT "curriculum_map_courses_term_fk" FOREIGN KEY ("CurriculumMapTerm_Id") REFERENCES "curriculum_map_terms"("Id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "curriculum_map_courses" ADD CONSTRAINT "curriculum_map_courses_course_fk" FOREIGN KEY ("AcademicCourseCatalog_Id") REFERENCES "academic_course_catalog"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "curriculum_prerequisites" (
  "Id" SERIAL NOT NULL,
  "CurriculumMap_Id" INTEGER NOT NULL,
  "Prerequisite_CurriculumMapCourse_Id" INTEGER NOT NULL,
  "Dependent_CurriculumMapCourse_Id" INTEGER NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "curriculum_prerequisites_pkey" PRIMARY KEY ("Id")
);
CREATE UNIQUE INDEX "curriculum_prerequisites_edge_key" ON "curriculum_prerequisites"("CurriculumMap_Id", "Prerequisite_CurriculumMapCourse_Id", "Dependent_CurriculumMapCourse_Id");
CREATE INDEX "curriculum_prerequisites_dependent_idx" ON "curriculum_prerequisites"("Dependent_CurriculumMapCourse_Id");
ALTER TABLE "curriculum_prerequisites" ADD CONSTRAINT "curriculum_prerequisites_map_fk" FOREIGN KEY ("CurriculumMap_Id") REFERENCES "curriculum_maps"("Id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "curriculum_prerequisites" ADD CONSTRAINT "curriculum_prerequisites_source_fk" FOREIGN KEY ("Prerequisite_CurriculumMapCourse_Id") REFERENCES "curriculum_map_courses"("Id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "curriculum_prerequisites" ADD CONSTRAINT "curriculum_prerequisites_target_fk" FOREIGN KEY ("Dependent_CurriculumMapCourse_Id") REFERENCES "curriculum_map_courses"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "course_curricular_documents" (
  "Id" SERIAL NOT NULL,
  "Institution_Id" INTEGER NOT NULL,
  "AcademicProgramCatalogEntry_Id" INTEGER NOT NULL,
  "CurriculumMap_Id" INTEGER NOT NULL,
  "AcademicCourseCatalog_Id" INTEGER NOT NULL,
  "academic_period" TEXT NOT NULL,
  "label" TEXT NOT NULL DEFAULT 'Microcurrículo',
  "status" "CourseDocumentStatus" NOT NULL DEFAULT 'DRAFT',
  "version" INTEGER NOT NULL DEFAULT 1,
  "Replaces_CourseCurricularDocument_Id" INTEGER,
  "content" JSONB NOT NULL DEFAULT '{}',
  "CreatedBy_User_Id" INTEGER NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "course_curricular_documents_pkey" PRIMARY KEY ("Id")
);
CREATE INDEX "course_curricular_documents_scope_status_idx" ON "course_curricular_documents"("Institution_Id", "AcademicProgramCatalogEntry_Id", "status");
CREATE INDEX "course_curricular_documents_course_period_idx" ON "course_curricular_documents"("AcademicCourseCatalog_Id", "academic_period");
ALTER TABLE "course_curricular_documents" ADD CONSTRAINT "course_curricular_documents_institution_fk" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "course_curricular_documents" ADD CONSTRAINT "course_curricular_documents_program_fk" FOREIGN KEY ("AcademicProgramCatalogEntry_Id") REFERENCES "academic_program_catalog"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "course_curricular_documents" ADD CONSTRAINT "course_curricular_documents_map_fk" FOREIGN KEY ("CurriculumMap_Id") REFERENCES "curriculum_maps"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "course_curricular_documents" ADD CONSTRAINT "course_curricular_documents_course_fk" FOREIGN KEY ("AcademicCourseCatalog_Id") REFERENCES "academic_course_catalog"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "course_curricular_documents" ADD CONSTRAINT "course_curricular_documents_created_by_fk" FOREIGN KEY ("CreatedBy_User_Id") REFERENCES "users"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "course_curricular_documents" ADD CONSTRAINT "course_curricular_documents_replaces_fk" FOREIGN KEY ("Replaces_CourseCurricularDocument_Id") REFERENCES "course_curricular_documents"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "course_document_events" (
  "Id" SERIAL NOT NULL,
  "CourseCurricularDocument_Id" INTEGER NOT NULL,
  "User_Id" INTEGER NOT NULL,
  "from_status" "CourseDocumentStatus",
  "to_status" "CourseDocumentStatus" NOT NULL,
  "note" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "course_document_events_pkey" PRIMARY KEY ("Id")
);
CREATE INDEX "course_document_events_document_created_idx" ON "course_document_events"("CourseCurricularDocument_Id", "created_at");
ALTER TABLE "course_document_events" ADD CONSTRAINT "course_document_events_document_fk" FOREIGN KEY ("CourseCurricularDocument_Id") REFERENCES "course_curricular_documents"("Id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "course_document_events" ADD CONSTRAINT "course_document_events_actor_fk" FOREIGN KEY ("User_Id") REFERENCES "users"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
