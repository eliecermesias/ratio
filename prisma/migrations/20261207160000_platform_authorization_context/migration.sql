CREATE TYPE "ResponsibilityCode" AS ENUM ('DOCENTE', 'COORDINADOR_CURRICULAR', 'DIRECTOR_PROGRAMA', 'DECANO', 'VICERRECTOR_ACADEMICO', 'RECTOR', 'ADMINISTRADOR_CURRICULAR');
CREATE TYPE "ResponsibilityScopeType" AS ENUM ('INSTITUTION', 'FACULTY', 'PROGRAM', 'COURSE', 'GROUP', 'ACADEMIC_PERIOD', 'DOCUMENT');
CREATE TYPE "ResponsibilityAssignmentStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'REVOKED', 'EXPIRED');
CREATE TYPE "TeachingAssignmentStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'CANCELLED', 'COMPLETED');

CREATE TABLE "institutional_responsibilities" (
  "Id" SERIAL NOT NULL,
  "code" "ResponsibilityCode" NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "permissions" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "institutional_responsibilities_pkey" PRIMARY KEY ("Id")
);
CREATE UNIQUE INDEX "institutional_responsibilities_code_key" ON "institutional_responsibilities"("code");

CREATE TABLE "responsibility_assignments" (
  "Id" SERIAL NOT NULL,
  "User_Id" INTEGER NOT NULL,
  "Institution_Id" INTEGER NOT NULL,
  "InstitutionalResponsibility_Id" INTEGER NOT NULL,
  "scope_type" "ResponsibilityScopeType" NOT NULL,
  "scope_id" INTEGER,
  "starts_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "ends_at" TIMESTAMP(3),
  "status" "ResponsibilityAssignmentStatus" NOT NULL DEFAULT 'ACTIVE',
  "AssignedBy_User_Id" INTEGER NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "responsibility_assignments_pkey" PRIMARY KEY ("Id")
);
CREATE INDEX "responsibility_assignments_user_institution_status_idx" ON "responsibility_assignments"("User_Id", "Institution_Id", "status", "starts_at", "ends_at");
CREATE INDEX "responsibility_assignments_scope_status_idx" ON "responsibility_assignments"("Institution_Id", "scope_type", "scope_id", "status");
CREATE INDEX "responsibility_assignments_responsibility_status_idx" ON "responsibility_assignments"("InstitutionalResponsibility_Id", "status");
ALTER TABLE "responsibility_assignments" ADD CONSTRAINT "responsibility_assignments_user_fk" FOREIGN KEY ("User_Id") REFERENCES "users"("Id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "responsibility_assignments" ADD CONSTRAINT "responsibility_assignments_institution_fk" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "responsibility_assignments" ADD CONSTRAINT "responsibility_assignments_responsibility_fk" FOREIGN KEY ("InstitutionalResponsibility_Id") REFERENCES "institutional_responsibilities"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "responsibility_assignments" ADD CONSTRAINT "responsibility_assignments_assigned_by_fk" FOREIGN KEY ("AssignedBy_User_Id") REFERENCES "users"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "teaching_assignments" (
  "Id" SERIAL NOT NULL,
  "User_Id" INTEGER NOT NULL,
  "Institution_Id" INTEGER NOT NULL,
  "AcademicProgramCatalogEntry_Id" INTEGER NOT NULL,
  "AcademicCourseCatalog_Id" INTEGER NOT NULL,
  "group_code" TEXT,
  "AcademicPeriod_Id" INTEGER NOT NULL,
  "starts_at" TIMESTAMP(3) NOT NULL,
  "ends_at" TIMESTAMP(3),
  "status" "TeachingAssignmentStatus" NOT NULL DEFAULT 'ACTIVE',
  "AssignedBy_User_Id" INTEGER NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "teaching_assignments_pkey" PRIMARY KEY ("Id")
);
CREATE INDEX "teaching_assignments_user_institution_status_idx" ON "teaching_assignments"("User_Id", "Institution_Id", "status", "starts_at", "ends_at");
CREATE INDEX "teaching_assignments_program_course_period_status_idx" ON "teaching_assignments"("AcademicProgramCatalogEntry_Id", "AcademicCourseCatalog_Id", "AcademicPeriod_Id", "status");
CREATE INDEX "teaching_assignments_institution_group_period_idx" ON "teaching_assignments"("Institution_Id", "group_code", "AcademicPeriod_Id");
ALTER TABLE "teaching_assignments" ADD CONSTRAINT "teaching_assignments_user_fk" FOREIGN KEY ("User_Id") REFERENCES "users"("Id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "teaching_assignments" ADD CONSTRAINT "teaching_assignments_institution_fk" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "teaching_assignments" ADD CONSTRAINT "teaching_assignments_program_fk" FOREIGN KEY ("AcademicProgramCatalogEntry_Id") REFERENCES "academic_program_catalog"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "teaching_assignments" ADD CONSTRAINT "teaching_assignments_course_fk" FOREIGN KEY ("AcademicCourseCatalog_Id") REFERENCES "academic_course_catalog"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "teaching_assignments" ADD CONSTRAINT "teaching_assignments_period_fk" FOREIGN KEY ("AcademicPeriod_Id") REFERENCES "academic_periods"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "teaching_assignments" ADD CONSTRAINT "teaching_assignments_assigned_by_fk" FOREIGN KEY ("AssignedBy_User_Id") REFERENCES "users"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "audit_events" ADD COLUMN "InstitutionalResponsibility_Id" INTEGER;
CREATE INDEX "audit_events_responsibility_occurred_idx" ON "audit_events"("InstitutionalResponsibility_Id", "occurred_at");
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_responsibility_fk" FOREIGN KEY ("InstitutionalResponsibility_Id") REFERENCES "institutional_responsibilities"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

INSERT INTO "institutional_responsibilities" ("code", "name", "description", "permissions", "updated_at") VALUES
  ('DOCENTE', 'Docente', 'Consulta docente limitada a asignaciones vigentes.', ARRAY['curricular.read_assigned']::TEXT[], CURRENT_TIMESTAMP),
  ('COORDINADOR_CURRICULAR', 'Coordinador curricular', 'Autoría y revisión curricular dentro del alcance asignado.', ARRAY['curricular.read', 'curricular.edit', 'curricular.review']::TEXT[], CURRENT_TIMESTAMP),
  ('DIRECTOR_PROGRAMA', 'Director de programa', 'Gobierno curricular de programas asignados.', ARRAY['curricular.read', 'curricular.edit', 'curricular.review', 'curricular.publish', 'teaching.assign']::TEXT[], CURRENT_TIMESTAMP),
  ('DECANO', 'Decano', 'Gobierno académico dentro de la facultad asignada.', ARRAY['curricular.read', 'curricular.review', 'curricular.publish', 'responsibility.delegate']::TEXT[], CURRENT_TIMESTAMP),
  ('VICERRECTOR_ACADEMICO', 'Vicerrector académico', 'Gobierno académico institucional según política.', ARRAY['curricular.read', 'curricular.review', 'curricular.publish', 'responsibility.delegate']::TEXT[], CURRENT_TIMESTAMP),
  ('RECTOR', 'Rector', 'Gobierno institucional según política.', ARRAY['curricular.read', 'curricular.review', 'curricular.publish', 'responsibility.delegate']::TEXT[], CURRENT_TIMESTAMP),
  ('ADMINISTRADOR_CURRICULAR', 'Administrador curricular', 'Soporte operativo curricular sin aprobación implícita.', ARRAY['curricular.read', 'curricular.support']::TEXT[], CURRENT_TIMESTAMP)
ON CONFLICT ("code") DO NOTHING;

INSERT INTO "responsibility_assignments" ("User_Id", "Institution_Id", "InstitutionalResponsibility_Id", "scope_type", "scope_id", "starts_at", "status", "AssignedBy_User_Id", "updated_at")
SELECT ui."User_Id", p."Institution_Id", r."Id", 'PROGRAM', up."AcademicProgramCatalogEntry_Id", GREATEST(ui."starts_at", up."created_at"), 'ACTIVE', ui."User_Id", CURRENT_TIMESTAMP
FROM "user_programs" up
JOIN "user_institutions" ui ON ui."Id" = up."UserInstitution_Id"
JOIN "academic_program_catalog" p ON p."Id" = up."AcademicProgramCatalogEntry_Id" AND p."Institution_Id" = ui."Institution_Id"
JOIN "institutional_responsibilities" r ON r."code" = 'DOCENTE'
WHERE ui."is_active" = true AND ui."is_archived" = false AND up."is_active" = true AND up."is_archived" = false AND up."disabled_by_institution" = false;
