CREATE TYPE "PlaneaIASessionPlanStatus" AS ENUM ('DRAFT', 'IN_REVIEW', 'APPROVED', 'ARCHIVED');

CREATE TABLE "planeaia_session_plans" (
  "Id" SERIAL NOT NULL,
  "Institution_Id" INTEGER NOT NULL,
  "AcademicProgramCatalogEntry_Id" INTEGER NOT NULL,
  "AcademicCourseCatalog_Id" INTEGER NOT NULL,
  "AcademicPeriod_Id" INTEGER NOT NULL,
  "TeachingAssignment_Id" INTEGER,
  "SyllabiaCourseDefinition_Id" INTEGER NOT NULL,
  "session_key" TEXT NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1,
  "status" "PlaneaIASessionPlanStatus" NOT NULL DEFAULT 'DRAFT',
  "group_code" TEXT,
  "session_date" TIMESTAMP(3),
  "title" TEXT,
  "duration_minutes" INTEGER,
  "content" JSONB NOT NULL DEFAULT '{}',
  "CreatedBy_User_Id" INTEGER NOT NULL,
  "ReviewedBy_User_Id" INTEGER,
  "reviewed_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "planeaia_session_plans_pkey" PRIMARY KEY ("Id")
);

CREATE TABLE "planeaia_session_plan_agenda_selections" (
  "Id" SERIAL NOT NULL,
  "Institution_Id" INTEGER NOT NULL,
  "PlaneaIASessionPlan_Id" INTEGER NOT NULL,
  "agenda_item_id" TEXT NOT NULL,
  "agenda_item_position" INTEGER NOT NULL,
  "agenda_item_snapshot" JSONB NOT NULL,
  "selection_order" INTEGER NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "planeaia_session_plan_agenda_selections_pkey" PRIMARY KEY ("Id")
);

CREATE UNIQUE INDEX "planeaia_session_plans_Institution_Id_session_key_version_key"
  ON "planeaia_session_plans"("Institution_Id", "session_key", "version");
CREATE INDEX "planeaia_session_plans_Institution_Id_AcademicCourseCatalog_Id_group_code_AcademicPeriod_Id_idx"
  ON "planeaia_session_plans"("Institution_Id", "AcademicCourseCatalog_Id", "group_code", "AcademicPeriod_Id");
CREATE INDEX "planeaia_session_plans_Institution_Id_AcademicProgramCatalogEntry_Id_AcademicPeriod_Id_status_idx"
  ON "planeaia_session_plans"("Institution_Id", "AcademicProgramCatalogEntry_Id", "AcademicPeriod_Id", "status");
CREATE INDEX "planeaia_session_plans_SyllabiaCourseDefinition_Id_version_idx"
  ON "planeaia_session_plans"("SyllabiaCourseDefinition_Id", "version");
CREATE UNIQUE INDEX "planeaia_session_plan_agenda_selections_PlaneaIASessionPlan_Id_agenda_item_id_key"
  ON "planeaia_session_plan_agenda_selections"("PlaneaIASessionPlan_Id", "agenda_item_id");
CREATE INDEX "planeaia_session_plan_agenda_selections_Institution_Id_agenda_item_id_idx"
  ON "planeaia_session_plan_agenda_selections"("Institution_Id", "agenda_item_id");
CREATE INDEX "planeaia_session_plan_agenda_selections_PlaneaIASessionPlan_Id_selection_order_idx"
  ON "planeaia_session_plan_agenda_selections"("PlaneaIASessionPlan_Id", "selection_order");

ALTER TABLE "planeaia_session_plans"
  ADD CONSTRAINT "planeaia_session_plans_Institution_Id_fkey"
  FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_session_plans_AcademicProgramCatalogEntry_Id_fkey"
  FOREIGN KEY ("AcademicProgramCatalogEntry_Id") REFERENCES "academic_program_catalog"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_session_plans_AcademicCourseCatalog_Id_fkey"
  FOREIGN KEY ("AcademicCourseCatalog_Id") REFERENCES "academic_course_catalog"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_session_plans_AcademicPeriod_Id_fkey"
  FOREIGN KEY ("AcademicPeriod_Id") REFERENCES "academic_periods"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_session_plans_TeachingAssignment_Id_fkey"
  FOREIGN KEY ("TeachingAssignment_Id") REFERENCES "teaching_assignments"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_session_plans_SyllabiaCourseDefinition_Id_fkey"
  FOREIGN KEY ("SyllabiaCourseDefinition_Id") REFERENCES "syllabia_course_definitions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_session_plans_CreatedBy_User_Id_fkey"
  FOREIGN KEY ("CreatedBy_User_Id") REFERENCES "users"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_session_plans_ReviewedBy_User_Id_fkey"
  FOREIGN KEY ("ReviewedBy_User_Id") REFERENCES "users"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "planeaia_session_plan_agenda_selections"
  ADD CONSTRAINT "planeaia_session_plan_agenda_selections_Institution_Id_fkey"
  FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_session_plan_agenda_selections_PlaneaIASessionPlan_Id_fkey"
  FOREIGN KEY ("PlaneaIASessionPlan_Id") REFERENCES "planeaia_session_plans"("Id") ON DELETE CASCADE ON UPDATE CASCADE;
