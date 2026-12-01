-- CreateEnum
CREATE TYPE "CatalogSourceKind" AS ENUM ('OFFICIAL_SYNC', 'MANUAL_VERIFIED');

-- CreateEnum
CREATE TYPE "InstitutionCampusType" AS ENUM ('PRINCIPAL', 'SECCIONAL');

-- CreateEnum
CREATE TYPE "InstitutionSector" AS ENUM ('OFICIAL', 'PRIVADO', 'REGIMEN_ESPECIAL');

-- CreateEnum
CREATE TYPE "AcademicCharacter" AS ENUM ('UNIVERSIDAD', 'INSTITUCION_UNIVERSITARIA', 'INSTITUCION_TECNOLOGICA', 'INSTITUCION_TECNICA_PROFESIONAL');

-- CreateEnum
CREATE TYPE "OfficialRecordStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "AccreditationType" AS ENUM ('MULTICAMPUS', 'PLACE_BASED');

-- CreateEnum
CREATE TYPE "AccreditationRecordStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'REVOKED');

-- CreateEnum
CREATE TYPE "UserInstitutionRole" AS ENUM ('DOCENTE');

-- CreateEnum
CREATE TYPE "MembershipOrigin" AS ENUM ('SELF_DECLARED');

-- CreateEnum
CREATE TYPE "CatalogSyncTrigger" AS ENUM ('AUTOMATIC', 'MANUAL');

-- CreateEnum
CREATE TYPE "CatalogSyncStatus" AS ENUM ('RUNNING', 'SUCCEEDED', 'PARTIAL', 'FAILED');

-- CreateEnum
CREATE TYPE "CatalogSyncIssueStatus" AS ENUM ('OPEN', 'RESOLVED', 'IGNORED');

-- CreateEnum
CREATE TYPE "MissingProgramRequestStatus" AS ENUM ('PENDING', 'IN_REVIEW', 'RESOLVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "OutboxStatus" AS ENUM ('PENDING', 'PROCESSING', 'SENT', 'FAILED');

-- CreateEnum
CREATE TYPE "AuditResult" AS ENUM ('SUCCESS', 'DENIED', 'ERROR');

-- CreateTable
CREATE TABLE "institutions" (
    "id" TEXT NOT NULL,
    "snies_code" TEXT NOT NULL,
    "nit" TEXT NOT NULL,
    "nit_check_digit" TEXT,
    "official_name" TEXT NOT NULL,
    "normalized_name" TEXT NOT NULL,
    "short_name" TEXT,
    "parent_institution_id" TEXT,
    "campus_type" "InstitutionCampusType" NOT NULL,
    "sector" "InstitutionSector" NOT NULL,
    "academic_character" "AcademicCharacter" NOT NULL,
    "legal_nature" TEXT NOT NULL,
    "official_status" "OfficialRecordStatus" NOT NULL,
    "country_code" TEXT NOT NULL DEFAULT 'CO',
    "department_code" TEXT,
    "department_name" TEXT NOT NULL,
    "municipality_code" TEXT,
    "municipality_name" TEXT NOT NULL,
    "address" TEXT,
    "website_url" TEXT,
    "legal_act_type" TEXT,
    "legal_act_number" TEXT,
    "legal_act_date" DATE,
    "source_kind" "CatalogSourceKind" NOT NULL,
    "source_record_id" TEXT,
    "source_updated_at" TIMESTAMP(3),
    "last_synced_at" TIMESTAMP(3),
    "source_hash" TEXT,
    "verification_evidence" TEXT,
    "is_enabled" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "institutions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "academic_program_catalog" (
    "id" TEXT NOT NULL,
    "institution_id" TEXT NOT NULL,
    "snies_code" TEXT NOT NULL,
    "unique_registration" TEXT,
    "official_name" TEXT NOT NULL,
    "normalized_name" TEXT NOT NULL,
    "official_status" "OfficialRecordStatus" NOT NULL,
    "academic_level" TEXT NOT NULL,
    "education_level" TEXT NOT NULL,
    "modality" TEXT NOT NULL,
    "men_recognition" TEXT,
    "cine_broad_field" TEXT,
    "cine_narrow_field" TEXT,
    "cine_detailed_field" TEXT,
    "source_kind" "CatalogSourceKind" NOT NULL,
    "source_record_id" TEXT,
    "source_updated_at" TIMESTAMP(3),
    "last_synced_at" TIMESTAMP(3),
    "source_hash" TEXT,
    "verification_evidence" TEXT,
    "is_enabled" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "academic_program_catalog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "program_offering_locations" (
    "id" TEXT NOT NULL,
    "program_id" TEXT NOT NULL,
    "department_code" TEXT,
    "department_name" TEXT NOT NULL,
    "municipality_code" TEXT,
    "municipality_name" TEXT NOT NULL,
    "address" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "program_offering_locations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "institutional_accreditations" (
    "id" TEXT NOT NULL,
    "institution_id" TEXT NOT NULL,
    "type" "AccreditationType" NOT NULL,
    "status" "AccreditationRecordStatus" NOT NULL,
    "resolution_number" TEXT NOT NULL,
    "issued_at" DATE NOT NULL,
    "starts_at" DATE NOT NULL,
    "expires_at" DATE NOT NULL,
    "validity_years" INTEGER NOT NULL,
    "notes" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "institutional_accreditations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accreditation_covered_places" (
    "id" TEXT NOT NULL,
    "accreditation_id" TEXT NOT NULL,
    "department_code" TEXT,
    "department_name" TEXT NOT NULL,
    "municipality_code" TEXT,
    "municipality_name" TEXT NOT NULL,

    CONSTRAINT "accreditation_covered_places_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "permissions" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT NOT NULL,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "global_roles" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "global_roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "role_permissions" (
    "role_id" TEXT NOT NULL,
    "permission_id" TEXT NOT NULL,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("role_id","permission_id")
);

-- CreateTable
CREATE TABLE "user_global_roles" (
    "user_id" TEXT NOT NULL,
    "role_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_global_roles_pkey" PRIMARY KEY ("user_id","role_id")
);

-- CreateTable
CREATE TABLE "user_institutions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "institution_id" TEXT NOT NULL,
    "role" "UserInstitutionRole" NOT NULL DEFAULT 'DOCENTE',
    "origin" "MembershipOrigin" NOT NULL DEFAULT 'SELF_DECLARED',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "starts_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ends_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_institutions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_programs" (
    "user_institution_id" TEXT NOT NULL,
    "program_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_programs_pkey" PRIMARY KEY ("user_institution_id","program_id")
);

-- CreateTable
CREATE TABLE "user_active_contexts" (
    "user_id" TEXT NOT NULL,
    "active_institution_id" TEXT NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_active_contexts_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "catalog_sync_runs" (
    "id" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "trigger" "CatalogSyncTrigger" NOT NULL,
    "status" "CatalogSyncStatus" NOT NULL DEFAULT 'RUNNING',
    "source_version" TEXT,
    "source_hash" TEXT,
    "period_key" TEXT,
    "requested_by" TEXT,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMP(3),
    "created_count" INTEGER NOT NULL DEFAULT 0,
    "updated_count" INTEGER NOT NULL DEFAULT 0,
    "inactive_count" INTEGER NOT NULL DEFAULT 0,
    "unchanged_count" INTEGER NOT NULL DEFAULT 0,
    "inconsistent_count" INTEGER NOT NULL DEFAULT 0,
    "failed_count" INTEGER NOT NULL DEFAULT 0,
    "error_message" TEXT,

    CONSTRAINT "catalog_sync_runs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalog_sync_issues" (
    "id" TEXT NOT NULL,
    "sync_run_id" TEXT NOT NULL,
    "status" "CatalogSyncIssueStatus" NOT NULL DEFAULT 'OPEN',
    "resource_type" TEXT NOT NULL,
    "external_key" TEXT,
    "code" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "payload" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMP(3),

    CONSTRAINT "catalog_sync_issues_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalog_sync_schedules" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "january_day" INTEGER NOT NULL DEFAULT 2,
    "july_day" INTEGER NOT NULL DEFAULT 2,
    "timezone" TEXT NOT NULL DEFAULT 'America/Bogota',
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "catalog_sync_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalog_missing_program_requests" (
    "id" TEXT NOT NULL,
    "created_by" TEXT NOT NULL,
    "institution_id" TEXT NOT NULL,
    "assigned_to" TEXT,
    "resolved_by" TEXT,
    "resolved_program_id" TEXT,
    "status" "MissingProgramRequestStatus" NOT NULL DEFAULT 'PENDING',
    "program_name" TEXT NOT NULL,
    "snies_code" TEXT,
    "location" TEXT,
    "comment" TEXT,
    "resolution_note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "resolved_at" TIMESTAMP(3),

    CONSTRAINT "catalog_missing_program_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "outbox_events" (
    "id" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "recipient" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "status" "OutboxStatus" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "next_attempt_at" TIMESTAMP(3),
    "last_error" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processed_at" TIMESTAMP(3),

    CONSTRAINT "outbox_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_events" (
    "id" TEXT NOT NULL,
    "actor_id" TEXT,
    "institution_id" TEXT,
    "action" TEXT NOT NULL,
    "resource_type" TEXT NOT NULL,
    "resource_id" TEXT,
    "result" "AuditResult" NOT NULL,
    "changes" JSONB,
    "technical_data" JSONB,
    "occurred_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "institutions_snies_code_key" ON "institutions"("snies_code");

-- CreateIndex
CREATE UNIQUE INDEX "institutions_nit_key" ON "institutions"("nit");

-- CreateIndex
CREATE INDEX "institutions_normalized_name_idx" ON "institutions"("normalized_name");

-- CreateIndex
CREATE INDEX "institutions_official_status_is_enabled_idx" ON "institutions"("official_status", "is_enabled");

-- CreateIndex
CREATE INDEX "institutions_sector_academic_character_idx" ON "institutions"("sector", "academic_character");

-- CreateIndex
CREATE INDEX "institutions_department_code_municipality_code_idx" ON "institutions"("department_code", "municipality_code");

-- CreateIndex
CREATE INDEX "institutions_parent_institution_id_idx" ON "institutions"("parent_institution_id");

-- CreateIndex
CREATE INDEX "academic_program_catalog_normalized_name_idx" ON "academic_program_catalog"("normalized_name");

-- CreateIndex
CREATE INDEX "academic_program_catalog_official_status_is_enabled_idx" ON "academic_program_catalog"("official_status", "is_enabled");

-- CreateIndex
CREATE INDEX "academic_program_catalog_institution_id_modality_idx" ON "academic_program_catalog"("institution_id", "modality");

-- CreateIndex
CREATE UNIQUE INDEX "academic_program_catalog_institution_id_snies_code_key" ON "academic_program_catalog"("institution_id", "snies_code");

-- CreateIndex
CREATE INDEX "program_offering_locations_department_code_municipality_cod_idx" ON "program_offering_locations"("department_code", "municipality_code");

-- CreateIndex
CREATE UNIQUE INDEX "program_offering_locations_program_id_department_name_munic_key" ON "program_offering_locations"("program_id", "department_name", "municipality_name");

-- CreateIndex
CREATE INDEX "institutional_accreditations_institution_id_expires_at_idx" ON "institutional_accreditations"("institution_id", "expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "institutional_accreditations_institution_id_resolution_numb_key" ON "institutional_accreditations"("institution_id", "resolution_number");

-- CreateIndex
CREATE UNIQUE INDEX "accreditation_covered_places_accreditation_id_department_na_key" ON "accreditation_covered_places"("accreditation_id", "department_name", "municipality_name");

-- CreateIndex
CREATE UNIQUE INDEX "permissions_code_key" ON "permissions"("code");

-- CreateIndex
CREATE UNIQUE INDEX "global_roles_code_key" ON "global_roles"("code");

-- CreateIndex
CREATE INDEX "user_institutions_institution_id_is_active_idx" ON "user_institutions"("institution_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "user_institutions_user_id_institution_id_key" ON "user_institutions"("user_id", "institution_id");

-- CreateIndex
CREATE INDEX "user_programs_program_id_idx" ON "user_programs"("program_id");

-- CreateIndex
CREATE INDEX "user_active_contexts_active_institution_id_idx" ON "user_active_contexts"("active_institution_id");

-- CreateIndex
CREATE INDEX "catalog_sync_runs_status_started_at_idx" ON "catalog_sync_runs"("status", "started_at");

-- CreateIndex
CREATE UNIQUE INDEX "catalog_sync_runs_source_period_key_key" ON "catalog_sync_runs"("source", "period_key");

-- CreateIndex
CREATE INDEX "catalog_sync_issues_sync_run_id_status_idx" ON "catalog_sync_issues"("sync_run_id", "status");

-- CreateIndex
CREATE INDEX "catalog_missing_program_requests_created_by_status_idx" ON "catalog_missing_program_requests"("created_by", "status");

-- CreateIndex
CREATE INDEX "catalog_missing_program_requests_institution_id_status_idx" ON "catalog_missing_program_requests"("institution_id", "status");

-- CreateIndex
CREATE INDEX "outbox_events_status_next_attempt_at_idx" ON "outbox_events"("status", "next_attempt_at");

-- CreateIndex
CREATE INDEX "audit_events_actor_id_occurred_at_idx" ON "audit_events"("actor_id", "occurred_at");

-- CreateIndex
CREATE INDEX "audit_events_institution_id_occurred_at_idx" ON "audit_events"("institution_id", "occurred_at");

-- CreateIndex
CREATE INDEX "audit_events_resource_type_resource_id_idx" ON "audit_events"("resource_type", "resource_id");

-- AddForeignKey
ALTER TABLE "institutions" ADD CONSTRAINT "institutions_parent_institution_id_fkey" FOREIGN KEY ("parent_institution_id") REFERENCES "institutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institutions" ADD CONSTRAINT "institutions_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institutions" ADD CONSTRAINT "institutions_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "academic_program_catalog" ADD CONSTRAINT "academic_program_catalog_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "institutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "academic_program_catalog" ADD CONSTRAINT "academic_program_catalog_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "academic_program_catalog" ADD CONSTRAINT "academic_program_catalog_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_offering_locations" ADD CONSTRAINT "program_offering_locations_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "academic_program_catalog"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institutional_accreditations" ADD CONSTRAINT "institutional_accreditations_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "institutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institutional_accreditations" ADD CONSTRAINT "institutional_accreditations_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institutional_accreditations" ADD CONSTRAINT "institutional_accreditations_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accreditation_covered_places" ADD CONSTRAINT "accreditation_covered_places_accreditation_id_fkey" FOREIGN KEY ("accreditation_id") REFERENCES "institutional_accreditations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "global_roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_global_roles" ADD CONSTRAINT "user_global_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_global_roles" ADD CONSTRAINT "user_global_roles_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "global_roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_institutions" ADD CONSTRAINT "user_institutions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_institutions" ADD CONSTRAINT "user_institutions_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "institutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_programs" ADD CONSTRAINT "user_programs_user_institution_id_fkey" FOREIGN KEY ("user_institution_id") REFERENCES "user_institutions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_programs" ADD CONSTRAINT "user_programs_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "academic_program_catalog"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_active_contexts" ADD CONSTRAINT "user_active_contexts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_active_contexts" ADD CONSTRAINT "user_active_contexts_active_institution_id_fkey" FOREIGN KEY ("active_institution_id") REFERENCES "institutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog_sync_runs" ADD CONSTRAINT "catalog_sync_runs_requested_by_fkey" FOREIGN KEY ("requested_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog_sync_issues" ADD CONSTRAINT "catalog_sync_issues_sync_run_id_fkey" FOREIGN KEY ("sync_run_id") REFERENCES "catalog_sync_runs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog_missing_program_requests" ADD CONSTRAINT "catalog_missing_program_requests_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog_missing_program_requests" ADD CONSTRAINT "catalog_missing_program_requests_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "institutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog_missing_program_requests" ADD CONSTRAINT "catalog_missing_program_requests_assigned_to_fkey" FOREIGN KEY ("assigned_to") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog_missing_program_requests" ADD CONSTRAINT "catalog_missing_program_requests_resolved_by_fkey" FOREIGN KEY ("resolved_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog_missing_program_requests" ADD CONSTRAINT "catalog_missing_program_requests_resolved_program_id_fkey" FOREIGN KEY ("resolved_program_id") REFERENCES "academic_program_catalog"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "institutions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
