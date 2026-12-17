-- Versioned curricular references, external frameworks and SyllabIA activity catalog.
ALTER TYPE "CurricularReferenceType" ADD VALUE IF NOT EXISTS 'PEO';

CREATE TYPE "CurricularReferenceOrigin" AS ENUM ('INSTITUTIONAL', 'PROGRAM', 'EXTERNAL', 'ACADEMIC_FRAMEWORK', 'LEGACY_UNCLASSIFIED');
CREATE TYPE "CurricularReferenceScope" AS ENUM ('INSTITUTION', 'FACULTY', 'PROGRAM', 'COURSE', 'DOCUMENT');
CREATE TYPE "CurricularReferenceStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'RETIRED', 'ARCHIVED', 'LEGACY');
CREATE TYPE "ExternalFrameworkSourceKind" AS ENUM ('CONTROLLED_MANIFEST', 'OFFICIAL_PUBLICATION', 'VERIFIED_IMPORT');
CREATE TYPE "ExternalFrameworkStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'RETIRED', 'ARCHIVED');
CREATE TYPE "CurricularReferenceRelationType" AS ENUM ('SUPPORTS', 'SATISFIES', 'DEMONSTRATES', 'ALIGNS_WITH', 'CONTRIBUTES_TO', 'PREREQUISITE_FOR');
CREATE TYPE "SyllabiaActivityTypeStatus" AS ENUM ('DRAFT', 'ACTIVE', 'INACTIVE', 'RETIRED');
CREATE TYPE "SyllabiaActivityStatus" AS ENUM ('DRAFT', 'ACTIVE', 'INACTIVE', 'ARCHIVED');

ALTER TABLE "curricular_references"
  ADD COLUMN "external_code" TEXT,
  ADD COLUMN "origin" "CurricularReferenceOrigin" NOT NULL DEFAULT 'PROGRAM',
  ADD COLUMN "scope" "CurricularReferenceScope" NOT NULL DEFAULT 'PROGRAM',
  ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN "status" "CurricularReferenceStatus" NOT NULL DEFAULT 'PUBLISHED',
  ADD COLUMN "source_uri" TEXT,
  ADD COLUMN "source_evidence" TEXT,
  ADD COLUMN "immutable" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "ExternalFramework_Id" INTEGER,
  ADD COLUMN "CreatedBy_User_Id" INTEGER;

DROP INDEX IF EXISTS "curricular_references_program_type_code_key";
CREATE UNIQUE INDEX "curricular_references_program_type_code_version_key"
  ON "curricular_references"("AcademicProgramCatalogEntry_Id", "type", "code", "version");
CREATE INDEX "curricular_references_scope_status_idx"
  ON "curricular_references"("Institution_Id", "AcademicProgramCatalogEntry_Id", "type", "status", "is_active");
CREATE INDEX "curricular_references_framework_version_idx"
  ON "curricular_references"("ExternalFramework_Id", "version");

CREATE TABLE "external_frameworks" (
  "Id" SERIAL NOT NULL,
  "Institution_Id" INTEGER,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "version" TEXT NOT NULL,
  "source_kind" "ExternalFrameworkSourceKind" NOT NULL,
  "source_uri" TEXT,
  "evidence" TEXT,
  "status" "ExternalFrameworkStatus" NOT NULL DEFAULT 'DRAFT',
  "immutable" BOOLEAN NOT NULL DEFAULT true,
  "CreatedBy_User_Id" INTEGER,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "external_frameworks_pkey" PRIMARY KEY ("Id")
);
CREATE UNIQUE INDEX "external_frameworks_code_version_key" ON "external_frameworks"("code", "version");
CREATE INDEX "external_frameworks_institution_status_idx" ON "external_frameworks"("Institution_Id", "status");
ALTER TABLE "external_frameworks" ADD CONSTRAINT "external_frameworks_institution_fk" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "external_frameworks" ADD CONSTRAINT "external_frameworks_created_by_fk" FOREIGN KEY ("CreatedBy_User_Id") REFERENCES "users"("Id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "curricular_references" ADD CONSTRAINT "curricular_references_framework_fk" FOREIGN KEY ("ExternalFramework_Id") REFERENCES "external_frameworks"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "curricular_references" ADD CONSTRAINT "curricular_references_created_by_fk" FOREIGN KEY ("CreatedBy_User_Id") REFERENCES "users"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "curricular_reference_relationships" (
  "Id" SERIAL NOT NULL,
  "Institution_Id" INTEGER NOT NULL,
  "AcademicProgramCatalogEntry_Id" INTEGER NOT NULL,
  "From_CurricularReference_Id" INTEGER NOT NULL,
  "To_CurricularReference_Id" INTEGER NOT NULL,
  "relation_type" "CurricularReferenceRelationType" NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1,
  "status" "CurricularReferenceStatus" NOT NULL DEFAULT 'PUBLISHED',
  "immutable" BOOLEAN NOT NULL DEFAULT false,
  "CreatedBy_User_Id" INTEGER,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "curricular_reference_relationships_pkey" PRIMARY KEY ("Id")
);
CREATE UNIQUE INDEX "curricular_reference_relationships_unique_key" ON "curricular_reference_relationships"("AcademicProgramCatalogEntry_Id", "From_CurricularReference_Id", "To_CurricularReference_Id", "relation_type", "version");
CREATE INDEX "curricular_reference_relationships_scope_status_idx" ON "curricular_reference_relationships"("Institution_Id", "AcademicProgramCatalogEntry_Id", "status");
CREATE INDEX "curricular_reference_relationships_references_idx" ON "curricular_reference_relationships"("From_CurricularReference_Id", "To_CurricularReference_Id");
ALTER TABLE "curricular_reference_relationships" ADD CONSTRAINT "curricular_reference_relationships_institution_fk" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "curricular_reference_relationships" ADD CONSTRAINT "curricular_reference_relationships_program_fk" FOREIGN KEY ("AcademicProgramCatalogEntry_Id") REFERENCES "academic_program_catalog"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "curricular_reference_relationships" ADD CONSTRAINT "curricular_reference_relationships_from_fk" FOREIGN KEY ("From_CurricularReference_Id") REFERENCES "curricular_references"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "curricular_reference_relationships" ADD CONSTRAINT "curricular_reference_relationships_to_fk" FOREIGN KEY ("To_CurricularReference_Id") REFERENCES "curricular_references"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "curricular_reference_relationships" ADD CONSTRAINT "curricular_reference_relationships_created_by_fk" FOREIGN KEY ("CreatedBy_User_Id") REFERENCES "users"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "syllabia_activity_types" (
  "Id" SERIAL NOT NULL,
  "Institution_Id" INTEGER,
  "base_code" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "description" TEXT,
  "version" INTEGER NOT NULL DEFAULT 1,
  "status" "SyllabiaActivityTypeStatus" NOT NULL DEFAULT 'ACTIVE',
  "is_base" BOOLEAN NOT NULL DEFAULT false,
  "Replaces_SyllabiaActivityType_Id" INTEGER,
  "CreatedBy_User_Id" INTEGER,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "syllabia_activity_types_pkey" PRIMARY KEY ("Id")
);
CREATE UNIQUE INDEX "syllabia_activity_types_base_version_institution_key" ON "syllabia_activity_types"("base_code", "version", "Institution_Id");
CREATE INDEX "syllabia_activity_types_institution_status_base_idx" ON "syllabia_activity_types"("Institution_Id", "status", "is_base");
ALTER TABLE "syllabia_activity_types" ADD CONSTRAINT "syllabia_activity_types_institution_fk" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "syllabia_activity_types" ADD CONSTRAINT "syllabia_activity_types_created_by_fk" FOREIGN KEY ("CreatedBy_User_Id") REFERENCES "users"("Id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "syllabia_activity_types" ADD CONSTRAINT "syllabia_activity_types_replaces_fk" FOREIGN KEY ("Replaces_SyllabiaActivityType_Id") REFERENCES "syllabia_activity_types"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "syllabia_activities" (
  "Id" SERIAL NOT NULL,
  "SyllabiaCourseDefinition_Id" INTEGER NOT NULL,
  "SyllabiaActivityType_Id" INTEGER NOT NULL,
  "activity_type_version" INTEGER NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "modality" TEXT,
  "dedication_minutes" INTEGER,
  "position" INTEGER NOT NULL DEFAULT 0,
  "status" "SyllabiaActivityStatus" NOT NULL DEFAULT 'ACTIVE',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "syllabia_activities_pkey" PRIMARY KEY ("Id")
);
CREATE UNIQUE INDEX "syllabia_activities_definition_position_key" ON "syllabia_activities"("SyllabiaCourseDefinition_Id", "position");
CREATE INDEX "syllabia_activities_definition_status_idx" ON "syllabia_activities"("SyllabiaCourseDefinition_Id", "status");
CREATE INDEX "syllabia_activities_type_version_idx" ON "syllabia_activities"("SyllabiaActivityType_Id", "activity_type_version");
ALTER TABLE "syllabia_activities" ADD CONSTRAINT "syllabia_activities_definition_fk" FOREIGN KEY ("SyllabiaCourseDefinition_Id") REFERENCES "syllabia_course_definitions"("Id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "syllabia_activities" ADD CONSTRAINT "syllabia_activities_type_fk" FOREIGN KEY ("SyllabiaActivityType_Id") REFERENCES "syllabia_activity_types"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "syllabia_activity_references" (
  "Id" SERIAL NOT NULL,
  "SyllabiaActivity_Id" INTEGER NOT NULL,
  "CurricularReference_Id" INTEGER NOT NULL,
  "relation_type" TEXT NOT NULL,
  CONSTRAINT "syllabia_activity_references_pkey" PRIMARY KEY ("Id")
);
CREATE UNIQUE INDEX "syllabia_activity_references_unique_key" ON "syllabia_activity_references"("SyllabiaActivity_Id", "CurricularReference_Id", "relation_type");
CREATE INDEX "syllabia_activity_references_reference_idx" ON "syllabia_activity_references"("CurricularReference_Id");
ALTER TABLE "syllabia_activity_references" ADD CONSTRAINT "syllabia_activity_references_activity_fk" FOREIGN KEY ("SyllabiaActivity_Id") REFERENCES "syllabia_activities"("Id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "syllabia_activity_references" ADD CONSTRAINT "syllabia_activity_references_reference_fk" FOREIGN KEY ("CurricularReference_Id") REFERENCES "curricular_references"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "syllabia_definition_snapshots" (
  "Id" SERIAL NOT NULL,
  "SyllabiaCourseDefinition_Id" INTEGER NOT NULL,
  "definition_version" INTEGER NOT NULL,
  "references" JSONB NOT NULL DEFAULT '[]',
  "relationships" JSONB NOT NULL DEFAULT '[]',
  "activities" JSONB NOT NULL DEFAULT '[]',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "syllabia_definition_snapshots_pkey" PRIMARY KEY ("Id")
);
CREATE UNIQUE INDEX "syllabia_definition_snapshots_definition_version_key" ON "syllabia_definition_snapshots"("SyllabiaCourseDefinition_Id", "definition_version");
CREATE INDEX "syllabia_definition_snapshots_definition_created_idx" ON "syllabia_definition_snapshots"("SyllabiaCourseDefinition_Id", "created_at");
ALTER TABLE "syllabia_definition_snapshots" ADD CONSTRAINT "syllabia_definition_snapshots_definition_fk" FOREIGN KEY ("SyllabiaCourseDefinition_Id") REFERENCES "syllabia_course_definitions"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "course_document_snapshots" (
  "Id" SERIAL NOT NULL,
  "CourseCurricularDocument_Id" INTEGER NOT NULL,
  "document_version" INTEGER NOT NULL,
  "content" JSONB NOT NULL DEFAULT '{}',
  "references" JSONB NOT NULL DEFAULT '[]',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "course_document_snapshots_pkey" PRIMARY KEY ("Id")
);
CREATE UNIQUE INDEX "course_document_snapshots_document_version_key" ON "course_document_snapshots"("CourseCurricularDocument_Id", "document_version");
CREATE INDEX "course_document_snapshots_document_created_idx" ON "course_document_snapshots"("CourseCurricularDocument_Id", "created_at");
ALTER TABLE "course_document_snapshots" ADD CONSTRAINT "course_document_snapshots_document_fk" FOREIGN KEY ("CourseCurricularDocument_Id") REFERENCES "course_curricular_documents"("Id") ON DELETE CASCADE ON UPDATE CASCADE;
