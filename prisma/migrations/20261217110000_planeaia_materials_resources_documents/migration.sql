CREATE TYPE "PlaneaIAMaterialVerificationStatus" AS ENUM ('UNVERIFIED', 'VERIFIED', 'REJECTED');
CREATE TYPE "PlaneaIAResourceCategory" AS ENUM ('AMBIENT', 'SOFTWARE', 'INSTRUMENT', 'EQUIPMENT', 'SUPPLY');
CREATE TYPE "PlaneaIAResourceAvailabilityStatus" AS ENUM ('AVAILABLE', 'PARTIAL', 'UNAVAILABLE', 'MAINTENANCE');
CREATE TYPE "PlaneaIAResourceRequestStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'IN_REVIEW', 'APPROVED', 'APPROVED_WITH_CHANGES', 'REJECTED');

ALTER TABLE "planeaia_session_plans"
  ADD COLUMN "CurriculumMap_Id" INTEGER;
ALTER TABLE "planeaia_session_plans"
  ADD CONSTRAINT "planeaia_session_plans_CurriculumMap_Id_fkey"
  FOREIGN KEY ("CurriculumMap_Id") REFERENCES "curriculum_maps"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "planeaia_material_suggestions" (
  "Id" SERIAL NOT NULL,
  "Institution_Id" INTEGER NOT NULL,
  "PlaneaIASessionPlan_Id" INTEGER,
  "AcademicCourseCatalog_Id" INTEGER,
  "agenda_item_id" TEXT,
  "title" TEXT NOT NULL,
  "material_type" TEXT NOT NULL,
  "source_url" TEXT,
  "source_identifier" TEXT,
  "provenance" TEXT NOT NULL,
  "license" TEXT,
  "relevance_reason" TEXT NOT NULL,
  "verification_status" "PlaneaIAMaterialVerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
  "provider" TEXT,
  "metadata" JSONB NOT NULL DEFAULT '{}',
  "CreatedBy_User_Id" INTEGER NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "planeaia_material_suggestions_pkey" PRIMARY KEY ("Id")
);

CREATE TABLE "planeaia_resource_items" (
  "Id" SERIAL NOT NULL,
  "Institution_Id" INTEGER NOT NULL,
  "name" TEXT NOT NULL,
  "resource_category" "PlaneaIAResourceCategory" NOT NULL,
  "unit" TEXT NOT NULL,
  "quantity_available" INTEGER,
  "availability_status" "PlaneaIAResourceAvailabilityStatus" NOT NULL DEFAULT 'AVAILABLE',
  "maintenance_starts_at" TIMESTAMP(3),
  "maintenance_ends_at" TIMESTAMP(3),
  "metadata" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "planeaia_resource_items_pkey" PRIMARY KEY ("Id")
);

CREATE TABLE "planeaia_resource_requests" (
  "Id" SERIAL NOT NULL,
  "Institution_Id" INTEGER NOT NULL,
  "AcademicProgramCatalogEntry_Id" INTEGER NOT NULL,
  "AcademicCourseCatalog_Id" INTEGER NOT NULL,
  "AcademicPeriod_Id" INTEGER NOT NULL,
  "PlaneaIASessionPlan_Id" INTEGER,
  "RequestedBy_User_Id" INTEGER NOT NULL,
  "status" "PlaneaIAResourceRequestStatus" NOT NULL DEFAULT 'DRAFT',
  "justification" TEXT NOT NULL,
  "decision_note" TEXT,
  "DecidedBy_User_Id" INTEGER,
  "decided_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "planeaia_resource_requests_pkey" PRIMARY KEY ("Id")
);

CREATE TABLE "planeaia_resource_request_items" (
  "Id" SERIAL NOT NULL,
  "Institution_Id" INTEGER NOT NULL,
  "PlaneaIAResourceRequest_Id" INTEGER NOT NULL,
  "PlaneaIAResourceItem_Id" INTEGER,
  "name_snapshot" TEXT NOT NULL,
  "category" "PlaneaIAResourceCategory" NOT NULL,
  "unit" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL,
  "needed_from" TIMESTAMP(3),
  "needed_until" TIMESTAMP(3),
  "notes" TEXT,
  CONSTRAINT "planeaia_resource_request_items_pkey" PRIMARY KEY ("Id")
);

CREATE TABLE "planeaia_resource_request_reviews" (
  "Id" SERIAL NOT NULL,
  "Institution_Id" INTEGER NOT NULL,
  "PlaneaIAResourceRequest_Id" INTEGER NOT NULL,
  "Reviewer_User_Id" INTEGER NOT NULL,
  "from_status" "PlaneaIAResourceRequestStatus",
  "to_status" "PlaneaIAResourceRequestStatus" NOT NULL,
  "note" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "planeaia_resource_request_reviews_pkey" PRIMARY KEY ("Id")
);

CREATE TABLE "planeaia_request_recipients" (
  "Id" SERIAL NOT NULL,
  "Institution_Id" INTEGER NOT NULL,
  "PlaneaIAResourceRequest_Id" INTEGER NOT NULL,
  "full_name" TEXT NOT NULL,
  "role_title" TEXT,
  "organization" TEXT,
  "email" TEXT,
  "address" TEXT,
  "snapshot" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "planeaia_request_recipients_pkey" PRIMARY KEY ("Id")
);

CREATE TABLE "planeaia_generated_documents" (
  "Id" SERIAL NOT NULL,
  "Institution_Id" INTEGER NOT NULL,
  "PlaneaIAResourceRequest_Id" INTEGER,
  "PlaneaIASessionPlan_Id" INTEGER,
  "PlaneaIARequestRecipient_Id" INTEGER,
  "document_type" TEXT NOT NULL,
  "format" TEXT NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1,
  "recipient_snapshot" JSONB NOT NULL,
  "content" JSONB NOT NULL,
  "CreatedBy_User_Id" INTEGER NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "planeaia_generated_documents_pkey" PRIMARY KEY ("Id")
);

CREATE UNIQUE INDEX "planeaia_material_suggestions_Institution_Id_course_agenda_idx"
  ON "planeaia_material_suggestions"("Institution_Id", "AcademicCourseCatalog_Id", "agenda_item_id", "Id");
CREATE INDEX "planeaia_material_suggestions_Institution_Id_verification_status_created_at_idx"
  ON "planeaia_material_suggestions"("Institution_Id", "verification_status", "created_at");
CREATE INDEX "planeaia_material_suggestions_PlaneaIASessionPlan_Id_idx"
  ON "planeaia_material_suggestions"("PlaneaIASessionPlan_Id");
CREATE UNIQUE INDEX "planeaia_resource_items_Institution_Id_category_name_key"
  ON "planeaia_resource_items"("Institution_Id", "resource_category", "name");
CREATE INDEX "planeaia_resource_items_Institution_Id_category_status_idx"
  ON "planeaia_resource_items"("Institution_Id", "resource_category", "availability_status");
CREATE INDEX "planeaia_resource_requests_Institution_Id_program_period_status_idx"
  ON "planeaia_resource_requests"("Institution_Id", "AcademicProgramCatalogEntry_Id", "AcademicPeriod_Id", "status");
CREATE INDEX "planeaia_resource_requests_Institution_Id_course_session_idx"
  ON "planeaia_resource_requests"("Institution_Id", "AcademicCourseCatalog_Id", "PlaneaIASessionPlan_Id");
CREATE INDEX "planeaia_resource_request_items_institution_request_idx"
  ON "planeaia_resource_request_items"("Institution_Id", "PlaneaIAResourceRequest_Id");
CREATE INDEX "planeaia_resource_request_items_institution_resource_idx"
  ON "planeaia_resource_request_items"("Institution_Id", "PlaneaIAResourceItem_Id");
CREATE INDEX "planeaia_resource_request_reviews_Institution_Id_request_created_at_idx"
  ON "planeaia_resource_request_reviews"("Institution_Id", "PlaneaIAResourceRequest_Id", "created_at");
CREATE INDEX "planeaia_request_recipients_Institution_Id_request_idx"
  ON "planeaia_request_recipients"("Institution_Id", "PlaneaIAResourceRequest_Id");
CREATE UNIQUE INDEX "planeaia_generated_documents_Institution_Id_request_type_version_key"
  ON "planeaia_generated_documents"("Institution_Id", "PlaneaIAResourceRequest_Id", "document_type", "version");
CREATE INDEX "planeaia_generated_documents_Institution_Id_session_created_at_idx"
  ON "planeaia_generated_documents"("Institution_Id", "PlaneaIASessionPlan_Id", "created_at");

ALTER TABLE "planeaia_material_suggestions"
  ADD CONSTRAINT "planeaia_material_suggestions_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_material_suggestions_PlaneaIASessionPlan_Id_fkey" FOREIGN KEY ("PlaneaIASessionPlan_Id") REFERENCES "planeaia_session_plans"("Id") ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_material_suggestions_AcademicCourseCatalog_Id_fkey" FOREIGN KEY ("AcademicCourseCatalog_Id") REFERENCES "academic_course_catalog"("Id") ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_material_suggestions_CreatedBy_User_Id_fkey" FOREIGN KEY ("CreatedBy_User_Id") REFERENCES "users"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "planeaia_resource_items"
  ADD CONSTRAINT "planeaia_resource_items_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "planeaia_resource_requests"
  ADD CONSTRAINT "planeaia_resource_requests_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_resource_requests_AcademicProgramCatalogEntry_Id_fkey" FOREIGN KEY ("AcademicProgramCatalogEntry_Id") REFERENCES "academic_program_catalog"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_resource_requests_AcademicCourseCatalog_Id_fkey" FOREIGN KEY ("AcademicCourseCatalog_Id") REFERENCES "academic_course_catalog"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_resource_requests_AcademicPeriod_Id_fkey" FOREIGN KEY ("AcademicPeriod_Id") REFERENCES "academic_periods"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_resource_requests_PlaneaIASessionPlan_Id_fkey" FOREIGN KEY ("PlaneaIASessionPlan_Id") REFERENCES "planeaia_session_plans"("Id") ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_resource_requests_RequestedBy_User_Id_fkey" FOREIGN KEY ("RequestedBy_User_Id") REFERENCES "users"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_resource_requests_DecidedBy_User_Id_fkey" FOREIGN KEY ("DecidedBy_User_Id") REFERENCES "users"("Id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "planeaia_resource_request_items"
  ADD CONSTRAINT "planeaia_resource_request_items_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_resource_request_items_PlaneaIAResourceRequest_Id_fkey" FOREIGN KEY ("PlaneaIAResourceRequest_Id") REFERENCES "planeaia_resource_requests"("Id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_resource_request_items_PlaneaIAResourceItem_Id_fkey" FOREIGN KEY ("PlaneaIAResourceItem_Id") REFERENCES "planeaia_resource_items"("Id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "planeaia_resource_request_reviews"
  ADD CONSTRAINT "planeaia_resource_request_reviews_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_resource_request_reviews_PlaneaIAResourceRequest_Id_fkey" FOREIGN KEY ("PlaneaIAResourceRequest_Id") REFERENCES "planeaia_resource_requests"("Id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_resource_request_reviews_Reviewer_User_Id_fkey" FOREIGN KEY ("Reviewer_User_Id") REFERENCES "users"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "planeaia_request_recipients"
  ADD CONSTRAINT "planeaia_request_recipients_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_request_recipients_PlaneaIAResourceRequest_Id_fkey" FOREIGN KEY ("PlaneaIAResourceRequest_Id") REFERENCES "planeaia_resource_requests"("Id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "planeaia_generated_documents"
  ADD CONSTRAINT "planeaia_generated_documents_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_generated_documents_PlaneaIAResourceRequest_Id_fkey" FOREIGN KEY ("PlaneaIAResourceRequest_Id") REFERENCES "planeaia_resource_requests"("Id") ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_generated_documents_PlaneaIASessionPlan_Id_fkey" FOREIGN KEY ("PlaneaIASessionPlan_Id") REFERENCES "planeaia_session_plans"("Id") ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_generated_documents_PlaneaIARequestRecipient_Id_fkey" FOREIGN KEY ("PlaneaIARequestRecipient_Id") REFERENCES "planeaia_request_recipients"("Id") ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_generated_documents_CreatedBy_User_Id_fkey" FOREIGN KEY ("CreatedBy_User_Id") REFERENCES "users"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
