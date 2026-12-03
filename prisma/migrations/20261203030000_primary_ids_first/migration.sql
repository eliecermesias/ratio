-- Rebuild every application table with its Id column physically first.
-- Data and serial values are copied before replacing the existing tables.
BEGIN;

CREATE SCHEMA "_ratio_id_first";
SET LOCAL search_path TO "_ratio_id_first", public;

-- CreateTable
CREATE TABLE "users" (
    "Id" SERIAL NOT NULL,
    "name" TEXT,
    "email" TEXT,
    "email_verified" TIMESTAMP(3),
    "image" TEXT,
    "password_hash" TEXT,
    "Default_UserAiConnection_Id" INTEGER,
    "Fallback_UserAiConnection_Id" INTEGER,
    "deactivated_at" TIMESTAMP(3),
    "account_mode" "AccountMode" NOT NULL DEFAULT 'INDIVIDUAL',
    "Institution_Id" INTEGER,
    "federated_onboarding_completed_at" TIMESTAMP(3),

    CONSTRAINT "users_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "accounts" (
    "Id" SERIAL NOT NULL,
    "User_Id" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "provider_account_id" TEXT NOT NULL,
    "refresh_token" TEXT,
    "access_token" TEXT,
    "expires_at" INTEGER,
    "token_type" TEXT,
    "scope" TEXT,
    "id_token" TEXT,
    "session_state" TEXT,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "Id" SERIAL NOT NULL,
    "session_token" TEXT NOT NULL,
    "User_Id" INTEGER NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "user_auth_sessions" (
    "Id" SERIAL NOT NULL,
    "session_id" TEXT NOT NULL,
    "User_Id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_activity_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "recent_auth_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMP(3),

    CONSTRAINT "user_auth_sessions_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "password_recovery_tokens" (
    "Id" SERIAL NOT NULL,
    "User_Id" INTEGER NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "consumed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "password_recovery_tokens_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "user_mfa_factors" (
    "Id" SERIAL NOT NULL,
    "User_Id" INTEGER NOT NULL,
    "method" "MfaMethod" NOT NULL DEFAULT 'TOTP',
    "status" "MfaFactorStatus" NOT NULL DEFAULT 'PENDING',
    "SecretEnvelope_Id" INTEGER,
    "credential_id" TEXT,
    "public_key" BYTEA,
    "sign_count" INTEGER NOT NULL DEFAULT 0,
    "enabled_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_mfa_factors_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "user_mfa_recovery_codes" (
    "Id" SERIAL NOT NULL,
    "UserMfaFactor_Id" INTEGER NOT NULL,
    "code_hash" TEXT NOT NULL,
    "consumed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_mfa_recovery_codes_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "personal_data_exports" (
    "Id" SERIAL NOT NULL,
    "User_Id" INTEGER NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "downloaded_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "personal_data_exports_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "verification_tokens" (
    "Id" SERIAL NOT NULL,
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "verification_tokens_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "institutions" (
    "Id" SERIAL NOT NULL,
    "snies_code" TEXT NOT NULL,
    "nit" TEXT,
    "nit_check_digit" TEXT,
    "official_name" TEXT NOT NULL,
    "normalized_name" TEXT NOT NULL,
    "short_name" TEXT,
    "local_name_override" TEXT,
    "correction_evidence" TEXT,
    "Institution_Id" INTEGER,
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
    "CreatedBy_User_Id" INTEGER,
    "UpdatedBy_User_Id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "institutions_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "institution_domain_evidence" (
    "Id" SERIAL NOT NULL,
    "Institution_Id" INTEGER NOT NULL,
    "domain" TEXT NOT NULL,
    "kind" "InstitutionDomainEvidenceKind" NOT NULL,
    "source_id" TEXT NOT NULL,
    "source_version" TEXT,
    "original_value" TEXT NOT NULL,
    "fingerprint" TEXT NOT NULL,
    "observed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_current" BOOLEAN NOT NULL DEFAULT true,
    "User_Id" INTEGER,
    "reviewed_at" TIMESTAMP(3),

    CONSTRAINT "institution_domain_evidence_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "institution_domain_candidates" (
    "Id" SERIAL NOT NULL,
    "Institution_Id" INTEGER NOT NULL,
    "domain" TEXT NOT NULL,
    "status" "InstitutionDomainCandidateStatus" NOT NULL,
    "reason_codes" TEXT[],
    "evidence_count" INTEGER NOT NULL DEFAULT 0,
    "evaluated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "institution_domain_candidates_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "institution_domain_bindings" (
    "Id" SERIAL NOT NULL,
    "Institution_Id" INTEGER NOT NULL,
    "domain" TEXT NOT NULL,
    "status" "InstitutionDomainBindingStatus" NOT NULL DEFAULT 'ACTIVE',
    "evidence_ids" TEXT[],
    "User_Id" INTEGER,
    "activated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "review_required_at" TIMESTAMP(3),

    CONSTRAINT "institution_domain_bindings_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "moodle_instances" (
    "Id" SERIAL NOT NULL,
    "Institution_Id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "canonical_url" TEXT NOT NULL,
    "version" TEXT,
    "status" "MoodleInstanceStatus" NOT NULL DEFAULT 'DISABLED',
    "auth_mode" "MoodleAuthMode" NOT NULL DEFAULT 'LINK_ONLY',
    "academic_scope" "MoodleAcademicScope" NOT NULL DEFAULT 'SHARED',
    "capabilities" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "moodle_instances_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "moodle_user_connections" (
    "Id" SERIAL NOT NULL,
    "User_Id" INTEGER NOT NULL,
    "Institution_Id" INTEGER NOT NULL,
    "MoodleInstance_Id" INTEGER NOT NULL,
    "SecretEnvelope_Id" INTEGER,
    "remote_user_id" TEXT,
    "display_label" TEXT,
    "status" "MoodleConnectionStatus" NOT NULL DEFAULT 'PENDING',
    "scopes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "capabilities" JSONB NOT NULL DEFAULT '{}',
    "verified_at" TIMESTAMP(3),
    "expires_at" TIMESTAMP(3),
    "revoked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "moodle_user_connections_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "moodle_courses" (
    "Id" SERIAL NOT NULL,
    "MoodleInstance_Id" INTEGER NOT NULL,
    "MoodleUserConnection_Id" INTEGER NOT NULL,
    "remote_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "short_name" TEXT,
    "canonical_url" TEXT,
    "is_available" BOOLEAN NOT NULL DEFAULT true,
    "last_seen_at" TIMESTAMP(3),
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "moodle_courses_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "moodle_course_program_links" (
    "Id" SERIAL NOT NULL,
    "MoodleCourse_Id" INTEGER NOT NULL,
    "AcademicProgramCatalogEntry_Id" INTEGER NOT NULL,
    "User_Id" INTEGER NOT NULL,
    "linked_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "moodle_course_program_links_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "user_preferences" (
    "Id" SERIAL NOT NULL,
    "User_Id" INTEGER NOT NULL,
    "locale" TEXT NOT NULL DEFAULT 'es-CO',
    "timezone" TEXT NOT NULL DEFAULT 'America/Bogota',
    "high_contrast" BOOLEAN NOT NULL DEFAULT false,
    "reduced_motion" BOOLEAN NOT NULL DEFAULT false,
    "density" "UserInterfaceDensity" NOT NULL DEFAULT 'COMFORTABLE',
    "color_scheme" "UserColorScheme" NOT NULL DEFAULT 'SYSTEM',
    "notification_preferences" JSONB NOT NULL DEFAULT '{}',
    "Institution_Id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_preferences_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "user_profiles" (
    "Id" SERIAL NOT NULL,
    "User_Id" INTEGER NOT NULL,
    "phone" TEXT,
    "cvlac_url" TEXT,
    "profession" TEXT,
    "knowledge_areas" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_profiles_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "ai_provider_definitions" (
    "Id" SERIAL NOT NULL,
    "kind" "AiProviderKind" NOT NULL,
    "display_name" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "supported_auth_methods" TEXT[],
    "capabilities" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_provider_definitions_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "secret_envelopes" (
    "Id" SERIAL NOT NULL,
    "User_Id" INTEGER NOT NULL,
    "purpose" TEXT NOT NULL,
    "ciphertext" BYTEA NOT NULL,
    "iv" BYTEA NOT NULL,
    "auth_tag" BYTEA NOT NULL,
    "key_version" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "secret_envelopes_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "user_ai_connections" (
    "Id" SERIAL NOT NULL,
    "User_Id" INTEGER NOT NULL,
    "AiProviderDefinition_Id" INTEGER NOT NULL,
    "SecretEnvelope_Id" INTEGER,
    "auth_method" "AiConnectionAuthMethod" NOT NULL,
    "status" "AiConnectionStatus" NOT NULL DEFAULT 'PENDING',
    "remote_account_label" TEXT,
    "scopes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "capabilities" JSONB NOT NULL DEFAULT '{}',
    "verified_at" TIMESTAMP(3),
    "expires_at" TIMESTAMP(3),
    "revoked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_ai_connections_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "academic_program_catalog" (
    "Id" SERIAL NOT NULL,
    "Institution_Id" INTEGER NOT NULL,
    "snies_code" TEXT NOT NULL,
    "unique_registration" TEXT,
    "official_name" TEXT NOT NULL,
    "local_name_override" TEXT,
    "correction_evidence" TEXT,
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
    "CreatedBy_User_Id" INTEGER,
    "UpdatedBy_User_Id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "academic_program_catalog_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "program_offering_locations" (
    "Id" SERIAL NOT NULL,
    "AcademicProgramCatalogEntry_Id" INTEGER NOT NULL,
    "department_code" TEXT,
    "department_name" TEXT NOT NULL,
    "municipality_code" TEXT,
    "municipality_name" TEXT NOT NULL,
    "address" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "program_offering_locations_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "institutional_accreditations" (
    "Id" SERIAL NOT NULL,
    "Institution_Id" INTEGER NOT NULL,
    "type" "AccreditationType" NOT NULL,
    "status" "AccreditationRecordStatus" NOT NULL,
    "resolution_number" TEXT NOT NULL,
    "issued_at" DATE NOT NULL,
    "starts_at" DATE NOT NULL,
    "expires_at" DATE NOT NULL,
    "validity_years" INTEGER NOT NULL,
    "notes" TEXT,
    "source_kind" "CatalogSourceKind" NOT NULL DEFAULT 'MANUAL_VERIFIED',
    "source_record_id" TEXT,
    "source_hash" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "CreatedBy_User_Id" INTEGER,
    "UpdatedBy_User_Id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "institutional_accreditations_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "accreditation_covered_places" (
    "Id" SERIAL NOT NULL,
    "InstitutionalAccreditation_Id" INTEGER NOT NULL,
    "department_code" TEXT,
    "department_name" TEXT NOT NULL,
    "municipality_code" TEXT,
    "municipality_name" TEXT NOT NULL,

    CONSTRAINT "accreditation_covered_places_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "permissions" (
    "Id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT NOT NULL,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "global_roles" (
    "Id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "global_roles_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "role_permissions" (
    "Id" SERIAL NOT NULL,
    "GlobalRole_Id" INTEGER NOT NULL,
    "Permission_Id" INTEGER NOT NULL,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "user_global_roles" (
    "Id" SERIAL NOT NULL,
    "User_Id" INTEGER NOT NULL,
    "GlobalRole_Id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_global_roles_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "user_institutions" (
    "Id" SERIAL NOT NULL,
    "User_Id" INTEGER NOT NULL,
    "Institution_Id" INTEGER NOT NULL,
    "role" "UserInstitutionRole" NOT NULL DEFAULT 'DOCENTE',
    "origin" "MembershipOrigin" NOT NULL DEFAULT 'SELF_DECLARED',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_archived" BOOLEAN NOT NULL DEFAULT false,
    "starts_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ends_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_institutions_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "user_programs" (
    "Id" SERIAL NOT NULL,
    "UserInstitution_Id" INTEGER NOT NULL,
    "AcademicProgramCatalogEntry_Id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_archived" BOOLEAN NOT NULL DEFAULT false,
    "disabled_by_institution" BOOLEAN NOT NULL DEFAULT false,
    "ends_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_programs_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "user_active_contexts" (
    "Id" SERIAL NOT NULL,
    "User_Id" INTEGER NOT NULL,
    "Institution_Id" INTEGER NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_active_contexts_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "catalog_sync_runs" (
    "Id" SERIAL NOT NULL,
    "source" TEXT NOT NULL,
    "trigger" "CatalogSyncTrigger" NOT NULL,
    "status" "CatalogSyncStatus" NOT NULL DEFAULT 'QUEUED',
    "stage" "CatalogSyncStage" NOT NULL DEFAULT 'QUEUED',
    "processed_items" INTEGER NOT NULL DEFAULT 0,
    "total_items" INTEGER NOT NULL DEFAULT 0,
    "progress_percent" INTEGER NOT NULL DEFAULT 0,
    "heartbeat_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "safe_message" TEXT,
    "source_version" TEXT,
    "source_hash" TEXT,
    "period_key" TEXT,
    "User_Id" INTEGER,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMP(3),
    "created_count" INTEGER NOT NULL DEFAULT 0,
    "updated_count" INTEGER NOT NULL DEFAULT 0,
    "inactive_count" INTEGER NOT NULL DEFAULT 0,
    "unchanged_count" INTEGER NOT NULL DEFAULT 0,
    "inconsistent_count" INTEGER NOT NULL DEFAULT 0,
    "failed_count" INTEGER NOT NULL DEFAULT 0,
    "institution_count" INTEGER NOT NULL DEFAULT 0,
    "program_count" INTEGER NOT NULL DEFAULT 0,
    "error_message" TEXT,

    CONSTRAINT "catalog_sync_runs_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "catalog_sync_staged_rows" (
    "Id" SERIAL NOT NULL,
    "CatalogSyncRun_Id" INTEGER NOT NULL,
    "resource_type" "CatalogSyncResourceType" NOT NULL,
    "external_key" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "catalog_sync_staged_rows_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "catalog_sync_issues" (
    "Id" SERIAL NOT NULL,
    "CatalogSyncRun_Id" INTEGER NOT NULL,
    "status" "CatalogSyncIssueStatus" NOT NULL DEFAULT 'OPEN',
    "resource_type" TEXT NOT NULL,
    "external_key" TEXT,
    "code" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "payload" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMP(3),

    CONSTRAINT "catalog_sync_issues_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "catalog_sync_schedules" (
    "Id" SERIAL NOT NULL,
    "january_day" INTEGER NOT NULL DEFAULT 2,
    "july_day" INTEGER NOT NULL DEFAULT 2,
    "timezone" TEXT NOT NULL DEFAULT 'America/Bogota',
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "catalog_sync_schedules_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "catalog_sync_leases" (
    "Id" SERIAL NOT NULL,
    "owner_id" TEXT NOT NULL,
    "acquired_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "heartbeat_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "catalog_sync_leases_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "catalog_missing_program_requests" (
    "Id" SERIAL NOT NULL,
    "CreatedBy_User_Id" INTEGER NOT NULL,
    "Institution_Id" INTEGER NOT NULL,
    "AssignedTo_User_Id" INTEGER,
    "ResolvedBy_User_Id" INTEGER,
    "AcademicProgramCatalogEntry_Id" INTEGER,
    "status" "MissingProgramRequestStatus" NOT NULL DEFAULT 'PENDING',
    "program_name" TEXT NOT NULL,
    "snies_code" TEXT,
    "location" TEXT,
    "comment" TEXT,
    "resolution_note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "resolved_at" TIMESTAMP(3),

    CONSTRAINT "catalog_missing_program_requests_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "outbox_events" (
    "Id" SERIAL NOT NULL,
    "topic" TEXT NOT NULL,
    "recipient" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "status" "OutboxStatus" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "next_attempt_at" TIMESTAMP(3),
    "last_error" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processed_at" TIMESTAMP(3),

    CONSTRAINT "outbox_events_pkey" PRIMARY KEY ("Id")
);

-- CreateTable
CREATE TABLE "audit_events" (
    "Id" SERIAL NOT NULL,
    "User_Id" INTEGER,
    "Institution_Id" INTEGER,
    "action" TEXT NOT NULL,
    "resource_type" TEXT NOT NULL,
    "resource_id" TEXT,
    "result" "AuditResult" NOT NULL,
    "changes" JSONB,
    "technical_data" JSONB,
    "occurred_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_events_pkey" PRIMARY KEY ("Id")
);

DO $copy_rows$
DECLARE
  v_table_name text;
  column_list text;
BEGIN
  FOREACH v_table_name IN ARRAY ARRAY['users',
    'accounts',
    'sessions',
    'user_auth_sessions',
    'password_recovery_tokens',
    'user_mfa_factors',
    'user_mfa_recovery_codes',
    'personal_data_exports',
    'verification_tokens',
    'institutions',
    'institution_domain_evidence',
    'institution_domain_candidates',
    'institution_domain_bindings',
    'moodle_instances',
    'moodle_user_connections',
    'moodle_courses',
    'moodle_course_program_links',
    'user_preferences',
    'user_profiles',
    'ai_provider_definitions',
    'secret_envelopes',
    'user_ai_connections',
    'academic_program_catalog',
    'program_offering_locations',
    'institutional_accreditations',
    'accreditation_covered_places',
    'permissions',
    'global_roles',
    'role_permissions',
    'user_global_roles',
    'user_institutions',
    'user_programs',
    'user_active_contexts',
    'catalog_sync_runs',
    'catalog_sync_staged_rows',
    'catalog_sync_issues',
    'catalog_sync_schedules',
    'catalog_sync_leases',
    'catalog_missing_program_requests',
    'outbox_events',
    'audit_events'] LOOP
    SELECT string_agg(format('%I', column_name), ', ' ORDER BY ordinal_position)
      INTO column_list
      FROM information_schema.columns
     WHERE table_schema = 'public' AND information_schema.columns.table_name = v_table_name;
    EXECUTE format(
      'INSERT INTO %I.%I (%s) SELECT %s FROM %I.%I',
      '_ratio_id_first', v_table_name, column_list, column_list, 'public', v_table_name
    );
    EXECUTE format(
      'SELECT setval(pg_get_serial_sequence(%L, %L), COALESCE(MAX("Id"), 1), COUNT(*) > 0) FROM %I.%I',
      format('%I.%I', '_ratio_id_first', v_table_name), 'Id', '_ratio_id_first', v_table_name
    );
  END LOOP;
END
$copy_rows$;

-- This consistency check is maintained by the earlier identity migration but is not represented in Prisma DDL.
ALTER TABLE "users" ADD CONSTRAINT "users_account_mode_institution_check"
  CHECK (((account_mode = 'INDIVIDUAL' AND "Institution_Id" IS NULL) OR (account_mode = 'CORPORATE' AND "Institution_Id" IS NOT NULL)));

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_Default_UserAiConnection_Id_key" ON "users"("Default_UserAiConnection_Id");

-- CreateIndex
CREATE UNIQUE INDEX "users_Fallback_UserAiConnection_Id_key" ON "users"("Fallback_UserAiConnection_Id");

-- CreateIndex
CREATE UNIQUE INDEX "accounts_provider_provider_account_id_key" ON "accounts"("provider", "provider_account_id");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_session_token_key" ON "sessions"("session_token");

-- CreateIndex
CREATE UNIQUE INDEX "user_auth_sessions_session_id_key" ON "user_auth_sessions"("session_id");

-- CreateIndex
CREATE INDEX "user_auth_sessions_User_Id_revoked_at_expires_at_idx" ON "user_auth_sessions"("User_Id", "revoked_at", "expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "password_recovery_tokens_token_hash_key" ON "password_recovery_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "password_recovery_tokens_User_Id_expires_at_idx" ON "password_recovery_tokens"("User_Id", "expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "user_mfa_factors_User_Id_key" ON "user_mfa_factors"("User_Id");

-- CreateIndex
CREATE UNIQUE INDEX "user_mfa_factors_SecretEnvelope_Id_key" ON "user_mfa_factors"("SecretEnvelope_Id");

-- CreateIndex
CREATE UNIQUE INDEX "user_mfa_factors_credential_id_key" ON "user_mfa_factors"("credential_id");

-- CreateIndex
CREATE INDEX "user_mfa_factors_User_Id_status_idx" ON "user_mfa_factors"("User_Id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "user_mfa_recovery_codes_code_hash_key" ON "user_mfa_recovery_codes"("code_hash");

-- CreateIndex
CREATE INDEX "user_mfa_recovery_codes_UserMfaFactor_Id_consumed_at_idx" ON "user_mfa_recovery_codes"("UserMfaFactor_Id", "consumed_at");

-- CreateIndex
CREATE UNIQUE INDEX "personal_data_exports_token_hash_key" ON "personal_data_exports"("token_hash");

-- CreateIndex
CREATE INDEX "personal_data_exports_User_Id_expires_at_idx" ON "personal_data_exports"("User_Id", "expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "verification_tokens_identifier_token_key" ON "verification_tokens"("identifier", "token");

-- CreateIndex
CREATE UNIQUE INDEX "institutions_snies_code_key" ON "institutions"("snies_code");

-- CreateIndex
CREATE INDEX "institutions_normalized_name_idx" ON "institutions"("normalized_name");

-- CreateIndex
CREATE INDEX "institutions_nit_idx" ON "institutions"("nit");

-- CreateIndex
CREATE INDEX "institutions_official_status_is_enabled_idx" ON "institutions"("official_status", "is_enabled");

-- CreateIndex
CREATE INDEX "institutions_sector_academic_character_idx" ON "institutions"("sector", "academic_character");

-- CreateIndex
CREATE INDEX "institutions_department_code_municipality_code_idx" ON "institutions"("department_code", "municipality_code");

-- CreateIndex
CREATE INDEX "institutions_Institution_Id_idx" ON "institutions"("Institution_Id");

-- CreateIndex
CREATE INDEX "institution_domain_evidence_domain_is_current_idx" ON "institution_domain_evidence"("domain", "is_current");

-- CreateIndex
CREATE INDEX "institution_domain_evidence_Institution_Id_observed_at_idx" ON "institution_domain_evidence"("Institution_Id", "observed_at");

-- CreateIndex
CREATE UNIQUE INDEX "institution_domain_evidence_Institution_Id_domain_kind_fing_key" ON "institution_domain_evidence"("Institution_Id", "domain", "kind", "fingerprint");

-- CreateIndex
CREATE INDEX "institution_domain_candidates_domain_status_idx" ON "institution_domain_candidates"("domain", "status");

-- CreateIndex
CREATE UNIQUE INDEX "institution_domain_candidates_Institution_Id_domain_key" ON "institution_domain_candidates"("Institution_Id", "domain");

-- CreateIndex
CREATE UNIQUE INDEX "institution_domain_bindings_domain_key" ON "institution_domain_bindings"("domain");

-- CreateIndex
CREATE INDEX "institution_domain_bindings_Institution_Id_status_idx" ON "institution_domain_bindings"("Institution_Id", "status");

-- CreateIndex
CREATE INDEX "moodle_instances_Institution_Id_status_idx" ON "moodle_instances"("Institution_Id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "moodle_instances_Institution_Id_canonical_url_key" ON "moodle_instances"("Institution_Id", "canonical_url");

-- CreateIndex
CREATE UNIQUE INDEX "moodle_user_connections_SecretEnvelope_Id_key" ON "moodle_user_connections"("SecretEnvelope_Id");

-- CreateIndex
CREATE INDEX "moodle_user_connections_User_Id_Institution_Id_status_idx" ON "moodle_user_connections"("User_Id", "Institution_Id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "moodle_user_connections_User_Id_MoodleInstance_Id_key" ON "moodle_user_connections"("User_Id", "MoodleInstance_Id");

-- CreateIndex
CREATE INDEX "moodle_courses_MoodleInstance_Id_is_available_idx" ON "moodle_courses"("MoodleInstance_Id", "is_available");

-- CreateIndex
CREATE UNIQUE INDEX "moodle_courses_MoodleUserConnection_Id_remote_id_key" ON "moodle_courses"("MoodleUserConnection_Id", "remote_id");

-- CreateIndex
CREATE INDEX "moodle_course_program_links_AcademicProgramCatalogEntry_Id_idx" ON "moodle_course_program_links"("AcademicProgramCatalogEntry_Id");

-- CreateIndex
CREATE UNIQUE INDEX "moodle_course_program_links_MoodleCourse_Id_AcademicProgram_key" ON "moodle_course_program_links"("MoodleCourse_Id", "AcademicProgramCatalogEntry_Id");

-- CreateIndex
CREATE INDEX "user_preferences_Institution_Id_idx" ON "user_preferences"("Institution_Id");

-- CreateIndex
CREATE UNIQUE INDEX "user_preferences_User_Id_key" ON "user_preferences"("User_Id");

-- CreateIndex
CREATE UNIQUE INDEX "user_profiles_User_Id_key" ON "user_profiles"("User_Id");

-- CreateIndex
CREATE UNIQUE INDEX "ai_provider_definitions_kind_key" ON "ai_provider_definitions"("kind");

-- CreateIndex
CREATE INDEX "secret_envelopes_User_Id_purpose_idx" ON "secret_envelopes"("User_Id", "purpose");

-- CreateIndex
CREATE UNIQUE INDEX "user_ai_connections_SecretEnvelope_Id_key" ON "user_ai_connections"("SecretEnvelope_Id");

-- CreateIndex
CREATE INDEX "user_ai_connections_User_Id_status_idx" ON "user_ai_connections"("User_Id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "user_ai_connections_User_Id_AiProviderDefinition_Id_key" ON "user_ai_connections"("User_Id", "AiProviderDefinition_Id");

-- CreateIndex
CREATE INDEX "academic_program_catalog_normalized_name_idx" ON "academic_program_catalog"("normalized_name");

-- CreateIndex
CREATE INDEX "academic_program_catalog_official_status_is_enabled_idx" ON "academic_program_catalog"("official_status", "is_enabled");

-- CreateIndex
CREATE INDEX "academic_program_catalog_Institution_Id_modality_idx" ON "academic_program_catalog"("Institution_Id", "modality");

-- CreateIndex
CREATE UNIQUE INDEX "academic_program_catalog_Institution_Id_snies_code_key" ON "academic_program_catalog"("Institution_Id", "snies_code");

-- CreateIndex
CREATE INDEX "program_offering_locations_department_code_municipality_cod_idx" ON "program_offering_locations"("department_code", "municipality_code");

-- CreateIndex
CREATE UNIQUE INDEX "program_offering_locations_AcademicProgramCatalogEntry_Id_d_key" ON "program_offering_locations"("AcademicProgramCatalogEntry_Id", "department_name", "municipality_name");

-- CreateIndex
CREATE INDEX "institutional_accreditations_Institution_Id_expires_at_idx" ON "institutional_accreditations"("Institution_Id", "expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "institutional_accreditations_Institution_Id_resolution_numb_key" ON "institutional_accreditations"("Institution_Id", "resolution_number");

-- CreateIndex
CREATE UNIQUE INDEX "accreditation_covered_places_InstitutionalAccreditation_Id__key" ON "accreditation_covered_places"("InstitutionalAccreditation_Id", "department_name", "municipality_name");

-- CreateIndex
CREATE UNIQUE INDEX "permissions_code_key" ON "permissions"("code");

-- CreateIndex
CREATE UNIQUE INDEX "global_roles_code_key" ON "global_roles"("code");

-- CreateIndex
CREATE UNIQUE INDEX "role_permissions_GlobalRole_Id_Permission_Id_key" ON "role_permissions"("GlobalRole_Id", "Permission_Id");

-- CreateIndex
CREATE UNIQUE INDEX "user_global_roles_User_Id_GlobalRole_Id_key" ON "user_global_roles"("User_Id", "GlobalRole_Id");

-- CreateIndex
CREATE INDEX "user_institutions_Institution_Id_is_active_idx" ON "user_institutions"("Institution_Id", "is_active");

-- CreateIndex
CREATE INDEX "user_institutions_User_Id_is_archived_idx" ON "user_institutions"("User_Id", "is_archived");

-- CreateIndex
CREATE UNIQUE INDEX "user_institutions_User_Id_Institution_Id_key" ON "user_institutions"("User_Id", "Institution_Id");

-- CreateIndex
CREATE INDEX "user_programs_AcademicProgramCatalogEntry_Id_idx" ON "user_programs"("AcademicProgramCatalogEntry_Id");

-- CreateIndex
CREATE INDEX "user_programs_UserInstitution_Id_is_active_idx" ON "user_programs"("UserInstitution_Id", "is_active");

-- CreateIndex
CREATE INDEX "user_programs_UserInstitution_Id_is_archived_idx" ON "user_programs"("UserInstitution_Id", "is_archived");

-- CreateIndex
CREATE INDEX "user_programs_UserInstitution_Id_disabled_by_institution_idx" ON "user_programs"("UserInstitution_Id", "disabled_by_institution");

-- CreateIndex
CREATE UNIQUE INDEX "user_programs_UserInstitution_Id_AcademicProgramCatalogEntr_key" ON "user_programs"("UserInstitution_Id", "AcademicProgramCatalogEntry_Id");

-- CreateIndex
CREATE INDEX "user_active_contexts_Institution_Id_idx" ON "user_active_contexts"("Institution_Id");

-- CreateIndex
CREATE UNIQUE INDEX "user_active_contexts_User_Id_key" ON "user_active_contexts"("User_Id");

-- CreateIndex
CREATE INDEX "catalog_sync_runs_status_started_at_idx" ON "catalog_sync_runs"("status", "started_at");

-- CreateIndex
CREATE UNIQUE INDEX "catalog_sync_runs_source_period_key_key" ON "catalog_sync_runs"("source", "period_key");

-- CreateIndex
CREATE INDEX "catalog_sync_staged_rows_CatalogSyncRun_Id_resource_type_idx" ON "catalog_sync_staged_rows"("CatalogSyncRun_Id", "resource_type");

-- CreateIndex
CREATE UNIQUE INDEX "catalog_sync_staged_rows_CatalogSyncRun_Id_resource_type_ex_key" ON "catalog_sync_staged_rows"("CatalogSyncRun_Id", "resource_type", "external_key");

-- CreateIndex
CREATE INDEX "catalog_sync_issues_CatalogSyncRun_Id_status_idx" ON "catalog_sync_issues"("CatalogSyncRun_Id", "status");

-- CreateIndex
CREATE INDEX "catalog_missing_program_requests_CreatedBy_User_Id_status_idx" ON "catalog_missing_program_requests"("CreatedBy_User_Id", "status");

-- CreateIndex
CREATE INDEX "catalog_missing_program_requests_Institution_Id_status_idx" ON "catalog_missing_program_requests"("Institution_Id", "status");

-- CreateIndex
CREATE INDEX "outbox_events_status_next_attempt_at_idx" ON "outbox_events"("status", "next_attempt_at");

-- CreateIndex
CREATE INDEX "audit_events_User_Id_occurred_at_idx" ON "audit_events"("User_Id", "occurred_at");

-- CreateIndex
CREATE INDEX "audit_events_Institution_Id_occurred_at_idx" ON "audit_events"("Institution_Id", "occurred_at");

-- CreateIndex
CREATE INDEX "audit_events_resource_type_resource_id_idx" ON "audit_events"("resource_type", "resource_id");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_Default_UserAiConnection_Id_fkey" FOREIGN KEY ("Default_UserAiConnection_Id") REFERENCES "user_ai_connections"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_Fallback_UserAiConnection_Id_fkey" FOREIGN KEY ("Fallback_UserAiConnection_Id") REFERENCES "user_ai_connections"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_User_Id_fkey" FOREIGN KEY ("User_Id") REFERENCES "users"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_User_Id_fkey" FOREIGN KEY ("User_Id") REFERENCES "users"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_auth_sessions" ADD CONSTRAINT "user_auth_sessions_User_Id_fkey" FOREIGN KEY ("User_Id") REFERENCES "users"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "password_recovery_tokens" ADD CONSTRAINT "password_recovery_tokens_User_Id_fkey" FOREIGN KEY ("User_Id") REFERENCES "users"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_mfa_factors" ADD CONSTRAINT "user_mfa_factors_User_Id_fkey" FOREIGN KEY ("User_Id") REFERENCES "users"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_mfa_factors" ADD CONSTRAINT "user_mfa_factors_SecretEnvelope_Id_fkey" FOREIGN KEY ("SecretEnvelope_Id") REFERENCES "secret_envelopes"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_mfa_recovery_codes" ADD CONSTRAINT "user_mfa_recovery_codes_UserMfaFactor_Id_fkey" FOREIGN KEY ("UserMfaFactor_Id") REFERENCES "user_mfa_factors"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personal_data_exports" ADD CONSTRAINT "personal_data_exports_User_Id_fkey" FOREIGN KEY ("User_Id") REFERENCES "users"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institutions" ADD CONSTRAINT "institutions_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institutions" ADD CONSTRAINT "institutions_CreatedBy_User_Id_fkey" FOREIGN KEY ("CreatedBy_User_Id") REFERENCES "users"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institutions" ADD CONSTRAINT "institutions_UpdatedBy_User_Id_fkey" FOREIGN KEY ("UpdatedBy_User_Id") REFERENCES "users"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_domain_evidence" ADD CONSTRAINT "institution_domain_evidence_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_domain_evidence" ADD CONSTRAINT "institution_domain_evidence_User_Id_fkey" FOREIGN KEY ("User_Id") REFERENCES "users"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_domain_candidates" ADD CONSTRAINT "institution_domain_candidates_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_domain_bindings" ADD CONSTRAINT "institution_domain_bindings_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_domain_bindings" ADD CONSTRAINT "institution_domain_bindings_User_Id_fkey" FOREIGN KEY ("User_Id") REFERENCES "users"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moodle_instances" ADD CONSTRAINT "moodle_instances_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moodle_user_connections" ADD CONSTRAINT "moodle_user_connections_User_Id_fkey" FOREIGN KEY ("User_Id") REFERENCES "users"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moodle_user_connections" ADD CONSTRAINT "moodle_user_connections_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moodle_user_connections" ADD CONSTRAINT "moodle_user_connections_MoodleInstance_Id_fkey" FOREIGN KEY ("MoodleInstance_Id") REFERENCES "moodle_instances"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moodle_user_connections" ADD CONSTRAINT "moodle_user_connections_SecretEnvelope_Id_fkey" FOREIGN KEY ("SecretEnvelope_Id") REFERENCES "secret_envelopes"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moodle_courses" ADD CONSTRAINT "moodle_courses_MoodleInstance_Id_fkey" FOREIGN KEY ("MoodleInstance_Id") REFERENCES "moodle_instances"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moodle_courses" ADD CONSTRAINT "moodle_courses_MoodleUserConnection_Id_fkey" FOREIGN KEY ("MoodleUserConnection_Id") REFERENCES "moodle_user_connections"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moodle_course_program_links" ADD CONSTRAINT "moodle_course_program_links_MoodleCourse_Id_fkey" FOREIGN KEY ("MoodleCourse_Id") REFERENCES "moodle_courses"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moodle_course_program_links" ADD CONSTRAINT "moodle_course_program_links_AcademicProgramCatalogEntry_Id_fkey" FOREIGN KEY ("AcademicProgramCatalogEntry_Id") REFERENCES "academic_program_catalog"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moodle_course_program_links" ADD CONSTRAINT "moodle_course_program_links_User_Id_fkey" FOREIGN KEY ("User_Id") REFERENCES "users"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_User_Id_fkey" FOREIGN KEY ("User_Id") REFERENCES "users"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_User_Id_fkey" FOREIGN KEY ("User_Id") REFERENCES "users"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "secret_envelopes" ADD CONSTRAINT "secret_envelopes_User_Id_fkey" FOREIGN KEY ("User_Id") REFERENCES "users"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_ai_connections" ADD CONSTRAINT "user_ai_connections_User_Id_fkey" FOREIGN KEY ("User_Id") REFERENCES "users"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_ai_connections" ADD CONSTRAINT "user_ai_connections_AiProviderDefinition_Id_fkey" FOREIGN KEY ("AiProviderDefinition_Id") REFERENCES "ai_provider_definitions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_ai_connections" ADD CONSTRAINT "user_ai_connections_SecretEnvelope_Id_fkey" FOREIGN KEY ("SecretEnvelope_Id") REFERENCES "secret_envelopes"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "academic_program_catalog" ADD CONSTRAINT "academic_program_catalog_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "academic_program_catalog" ADD CONSTRAINT "academic_program_catalog_CreatedBy_User_Id_fkey" FOREIGN KEY ("CreatedBy_User_Id") REFERENCES "users"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "academic_program_catalog" ADD CONSTRAINT "academic_program_catalog_UpdatedBy_User_Id_fkey" FOREIGN KEY ("UpdatedBy_User_Id") REFERENCES "users"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_offering_locations" ADD CONSTRAINT "program_offering_locations_AcademicProgramCatalogEntry_Id_fkey" FOREIGN KEY ("AcademicProgramCatalogEntry_Id") REFERENCES "academic_program_catalog"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institutional_accreditations" ADD CONSTRAINT "institutional_accreditations_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institutional_accreditations" ADD CONSTRAINT "institutional_accreditations_CreatedBy_User_Id_fkey" FOREIGN KEY ("CreatedBy_User_Id") REFERENCES "users"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institutional_accreditations" ADD CONSTRAINT "institutional_accreditations_UpdatedBy_User_Id_fkey" FOREIGN KEY ("UpdatedBy_User_Id") REFERENCES "users"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accreditation_covered_places" ADD CONSTRAINT "accreditation_covered_places_InstitutionalAccreditation_Id_fkey" FOREIGN KEY ("InstitutionalAccreditation_Id") REFERENCES "institutional_accreditations"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_GlobalRole_Id_fkey" FOREIGN KEY ("GlobalRole_Id") REFERENCES "global_roles"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_Permission_Id_fkey" FOREIGN KEY ("Permission_Id") REFERENCES "permissions"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_global_roles" ADD CONSTRAINT "user_global_roles_User_Id_fkey" FOREIGN KEY ("User_Id") REFERENCES "users"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_global_roles" ADD CONSTRAINT "user_global_roles_GlobalRole_Id_fkey" FOREIGN KEY ("GlobalRole_Id") REFERENCES "global_roles"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_institutions" ADD CONSTRAINT "user_institutions_User_Id_fkey" FOREIGN KEY ("User_Id") REFERENCES "users"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_institutions" ADD CONSTRAINT "user_institutions_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_programs" ADD CONSTRAINT "user_programs_UserInstitution_Id_fkey" FOREIGN KEY ("UserInstitution_Id") REFERENCES "user_institutions"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_programs" ADD CONSTRAINT "user_programs_AcademicProgramCatalogEntry_Id_fkey" FOREIGN KEY ("AcademicProgramCatalogEntry_Id") REFERENCES "academic_program_catalog"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_active_contexts" ADD CONSTRAINT "user_active_contexts_User_Id_fkey" FOREIGN KEY ("User_Id") REFERENCES "users"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_active_contexts" ADD CONSTRAINT "user_active_contexts_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog_sync_runs" ADD CONSTRAINT "catalog_sync_runs_User_Id_fkey" FOREIGN KEY ("User_Id") REFERENCES "users"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog_sync_staged_rows" ADD CONSTRAINT "catalog_sync_staged_rows_CatalogSyncRun_Id_fkey" FOREIGN KEY ("CatalogSyncRun_Id") REFERENCES "catalog_sync_runs"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog_sync_issues" ADD CONSTRAINT "catalog_sync_issues_CatalogSyncRun_Id_fkey" FOREIGN KEY ("CatalogSyncRun_Id") REFERENCES "catalog_sync_runs"("Id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog_missing_program_requests" ADD CONSTRAINT "catalog_missing_program_requests_CreatedBy_User_Id_fkey" FOREIGN KEY ("CreatedBy_User_Id") REFERENCES "users"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog_missing_program_requests" ADD CONSTRAINT "catalog_missing_program_requests_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog_missing_program_requests" ADD CONSTRAINT "catalog_missing_program_requests_AssignedTo_User_Id_fkey" FOREIGN KEY ("AssignedTo_User_Id") REFERENCES "users"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog_missing_program_requests" ADD CONSTRAINT "catalog_missing_program_requests_ResolvedBy_User_Id_fkey" FOREIGN KEY ("ResolvedBy_User_Id") REFERENCES "users"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog_missing_program_requests" ADD CONSTRAINT "catalog_missing_program_requests_AcademicProgramCatalogEnt_fkey" FOREIGN KEY ("AcademicProgramCatalogEntry_Id") REFERENCES "academic_program_catalog"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_User_Id_fkey" FOREIGN KEY ("User_Id") REFERENCES "users"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

DROP TABLE IF EXISTS public."users" CASCADE;
DROP TABLE IF EXISTS public."accounts" CASCADE;
DROP TABLE IF EXISTS public."sessions" CASCADE;
DROP TABLE IF EXISTS public."user_auth_sessions" CASCADE;
DROP TABLE IF EXISTS public."password_recovery_tokens" CASCADE;
DROP TABLE IF EXISTS public."user_mfa_factors" CASCADE;
DROP TABLE IF EXISTS public."user_mfa_recovery_codes" CASCADE;
DROP TABLE IF EXISTS public."personal_data_exports" CASCADE;
DROP TABLE IF EXISTS public."verification_tokens" CASCADE;
DROP TABLE IF EXISTS public."institutions" CASCADE;
DROP TABLE IF EXISTS public."institution_domain_evidence" CASCADE;
DROP TABLE IF EXISTS public."institution_domain_candidates" CASCADE;
DROP TABLE IF EXISTS public."institution_domain_bindings" CASCADE;
DROP TABLE IF EXISTS public."moodle_instances" CASCADE;
DROP TABLE IF EXISTS public."moodle_user_connections" CASCADE;
DROP TABLE IF EXISTS public."moodle_courses" CASCADE;
DROP TABLE IF EXISTS public."moodle_course_program_links" CASCADE;
DROP TABLE IF EXISTS public."user_preferences" CASCADE;
DROP TABLE IF EXISTS public."user_profiles" CASCADE;
DROP TABLE IF EXISTS public."ai_provider_definitions" CASCADE;
DROP TABLE IF EXISTS public."secret_envelopes" CASCADE;
DROP TABLE IF EXISTS public."user_ai_connections" CASCADE;
DROP TABLE IF EXISTS public."academic_program_catalog" CASCADE;
DROP TABLE IF EXISTS public."program_offering_locations" CASCADE;
DROP TABLE IF EXISTS public."institutional_accreditations" CASCADE;
DROP TABLE IF EXISTS public."accreditation_covered_places" CASCADE;
DROP TABLE IF EXISTS public."permissions" CASCADE;
DROP TABLE IF EXISTS public."global_roles" CASCADE;
DROP TABLE IF EXISTS public."role_permissions" CASCADE;
DROP TABLE IF EXISTS public."user_global_roles" CASCADE;
DROP TABLE IF EXISTS public."user_institutions" CASCADE;
DROP TABLE IF EXISTS public."user_programs" CASCADE;
DROP TABLE IF EXISTS public."user_active_contexts" CASCADE;
DROP TABLE IF EXISTS public."catalog_sync_runs" CASCADE;
DROP TABLE IF EXISTS public."catalog_sync_staged_rows" CASCADE;
DROP TABLE IF EXISTS public."catalog_sync_issues" CASCADE;
DROP TABLE IF EXISTS public."catalog_sync_schedules" CASCADE;
DROP TABLE IF EXISTS public."catalog_sync_leases" CASCADE;
DROP TABLE IF EXISTS public."catalog_missing_program_requests" CASCADE;
DROP TABLE IF EXISTS public."outbox_events" CASCADE;
DROP TABLE IF EXISTS public."audit_events" CASCADE;

ALTER TABLE "_ratio_id_first"."users" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."accounts" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."sessions" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."user_auth_sessions" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."password_recovery_tokens" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."user_mfa_factors" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."user_mfa_recovery_codes" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."personal_data_exports" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."verification_tokens" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."institutions" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."institution_domain_evidence" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."institution_domain_candidates" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."institution_domain_bindings" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."moodle_instances" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."moodle_user_connections" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."moodle_courses" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."moodle_course_program_links" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."user_preferences" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."user_profiles" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."ai_provider_definitions" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."secret_envelopes" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."user_ai_connections" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."academic_program_catalog" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."program_offering_locations" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."institutional_accreditations" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."accreditation_covered_places" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."permissions" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."global_roles" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."role_permissions" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."user_global_roles" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."user_institutions" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."user_programs" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."user_active_contexts" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."catalog_sync_runs" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."catalog_sync_staged_rows" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."catalog_sync_issues" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."catalog_sync_schedules" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."catalog_sync_leases" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."catalog_missing_program_requests" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."outbox_events" SET SCHEMA public;
ALTER TABLE "_ratio_id_first"."audit_events" SET SCHEMA public;

DROP SCHEMA "_ratio_id_first";
SET LOCAL search_path TO public;
COMMIT;
