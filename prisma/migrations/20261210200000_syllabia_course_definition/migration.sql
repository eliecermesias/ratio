-- SyllabIA owns the versioned course definition while CurricIA remains the
-- source of curricular structure and references.
CREATE TYPE "SyllabiaDefinitionStatus" AS ENUM ('DRAFT', 'IN_REVIEW', 'APPROVED', 'PUBLISHED');

CREATE TABLE "syllabia_course_definitions" (
    "Id" SERIAL NOT NULL,
    "Institution_Id" INTEGER NOT NULL,
    "AcademicProgramCatalogEntry_Id" INTEGER NOT NULL,
    "AcademicCourseCatalog_Id" INTEGER NOT NULL,
    "CurriculumMap_Id" INTEGER NOT NULL,
    "CourseCurricularDocument_Id" INTEGER NOT NULL,
    "source_map_version" INTEGER NOT NULL,
    "source_document_version" INTEGER NOT NULL,
    "source_fingerprint" TEXT NOT NULL,
    "content" JSONB NOT NULL DEFAULT '{}',
    "entry_profile" JSONB NOT NULL DEFAULT '{}',
    "exit_profile" JSONB NOT NULL DEFAULT '{}',
    "mastery_criteria" JSONB NOT NULL DEFAULT '{}',
    "market_validation" JSONB,
    "source_outdated" BOOLEAN NOT NULL DEFAULT false,
    "status" "SyllabiaDefinitionStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "Replaces_SyllabiaCourseDefinition_Id" INTEGER,
    "CreatedBy_User_Id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "syllabia_course_definitions_pkey" PRIMARY KEY ("Id")
);

CREATE TABLE "syllabia_definition_references" (
    "Id" SERIAL NOT NULL,
    "SyllabiaCourseDefinition_Id" INTEGER NOT NULL,
    "CurricularReference_Id" INTEGER NOT NULL,
    "relation_label" TEXT,

    CONSTRAINT "syllabia_definition_references_pkey" PRIMARY KEY ("Id")
);

CREATE TABLE "syllabia_definition_events" (
    "Id" SERIAL NOT NULL,
    "SyllabiaCourseDefinition_Id" INTEGER NOT NULL,
    "User_Id" INTEGER NOT NULL,
    "from_status" "SyllabiaDefinitionStatus",
    "to_status" "SyllabiaDefinitionStatus" NOT NULL,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "syllabia_definition_events_pkey" PRIMARY KEY ("Id")
);

CREATE UNIQUE INDEX "syllabia_course_definitions_program_course_version_key"
ON "syllabia_course_definitions"("AcademicProgramCatalogEntry_Id", "AcademicCourseCatalog_Id", "version");

CREATE INDEX "syllabia_course_definitions_scope_status_idx"
ON "syllabia_course_definitions"("Institution_Id", "AcademicProgramCatalogEntry_Id", "AcademicCourseCatalog_Id", "status");

CREATE INDEX "syllabia_course_definitions_source_map_idx"
ON "syllabia_course_definitions"("CurriculumMap_Id", "source_map_version");

CREATE INDEX "syllabia_course_definitions_source_document_idx"
ON "syllabia_course_definitions"("CourseCurricularDocument_Id", "source_document_version");

CREATE UNIQUE INDEX "syllabia_definition_references_definition_reference_key"
ON "syllabia_definition_references"("SyllabiaCourseDefinition_Id", "CurricularReference_Id");

CREATE INDEX "syllabia_definition_references_reference_idx"
ON "syllabia_definition_references"("CurricularReference_Id");

CREATE INDEX "syllabia_definition_events_definition_created_idx"
ON "syllabia_definition_events"("SyllabiaCourseDefinition_Id", "created_at");

ALTER TABLE "syllabia_course_definitions"
ADD CONSTRAINT "syllabia_course_definitions_institution_fk"
FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "syllabia_course_definitions"
ADD CONSTRAINT "syllabia_course_definitions_program_fk"
FOREIGN KEY ("AcademicProgramCatalogEntry_Id") REFERENCES "academic_program_catalog"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "syllabia_course_definitions"
ADD CONSTRAINT "syllabia_course_definitions_course_fk"
FOREIGN KEY ("AcademicCourseCatalog_Id") REFERENCES "academic_course_catalog"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "syllabia_course_definitions"
ADD CONSTRAINT "syllabia_course_definitions_map_fk"
FOREIGN KEY ("CurriculumMap_Id") REFERENCES "curriculum_maps"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "syllabia_course_definitions"
ADD CONSTRAINT "syllabia_course_definitions_document_fk"
FOREIGN KEY ("CourseCurricularDocument_Id") REFERENCES "course_curricular_documents"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "syllabia_course_definitions"
ADD CONSTRAINT "syllabia_course_definitions_created_by_fk"
FOREIGN KEY ("CreatedBy_User_Id") REFERENCES "users"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "syllabia_course_definitions"
ADD CONSTRAINT "syllabia_course_definitions_replaces_fk"
FOREIGN KEY ("Replaces_SyllabiaCourseDefinition_Id") REFERENCES "syllabia_course_definitions"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "syllabia_definition_references"
ADD CONSTRAINT "syllabia_definition_references_definition_fk"
FOREIGN KEY ("SyllabiaCourseDefinition_Id") REFERENCES "syllabia_course_definitions"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "syllabia_definition_references"
ADD CONSTRAINT "syllabia_definition_references_reference_fk"
FOREIGN KEY ("CurricularReference_Id") REFERENCES "curricular_references"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "syllabia_definition_events"
ADD CONSTRAINT "syllabia_definition_events_definition_fk"
FOREIGN KEY ("SyllabiaCourseDefinition_Id") REFERENCES "syllabia_course_definitions"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "syllabia_definition_events"
ADD CONSTRAINT "syllabia_definition_events_actor_fk"
FOREIGN KEY ("User_Id") REFERENCES "users"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
