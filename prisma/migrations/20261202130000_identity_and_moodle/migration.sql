-- CreateEnum
CREATE TYPE "AccountMode" AS ENUM ('INDIVIDUAL', 'CORPORATE');

-- CreateEnum
CREATE TYPE "InstitutionDomainEvidenceKind" AS ENUM ('OFFICIAL_WEBSITE', 'OFFICIAL_CONTACT_EMAIL', 'VERIFIED_FEDERATED_LOGIN', 'MANUAL_REVIEW');

-- CreateEnum
CREATE TYPE "InstitutionDomainCandidateStatus" AS ENUM ('HIGH_CONFIDENCE', 'MEDIUM_CONFIDENCE', 'AMBIGUOUS', 'EXCLUDED', 'UNDER_REVIEW');

-- CreateEnum
CREATE TYPE "InstitutionDomainBindingStatus" AS ENUM ('ACTIVE', 'REVIEW_REQUIRED', 'REVOKED');

-- CreateEnum
CREATE TYPE "MoodleInstanceStatus" AS ENUM ('DISABLED', 'ENABLED', 'DEGRADED');

-- CreateEnum
CREATE TYPE "MoodleAuthMode" AS ENUM ('OAUTH2', 'WEB_SERVICE', 'LINK_ONLY');

-- CreateEnum
CREATE TYPE "MoodleAcademicScope" AS ENUM ('UNDERGRADUATE', 'POSTGRADUATE', 'SHARED', 'OTHER');

-- CreateEnum
CREATE TYPE "MoodleConnectionStatus" AS ENUM ('PENDING', 'CONNECTED', 'EXPIRED', 'REVOKED', 'ERROR');

-- AlterEnum
ALTER TYPE "MembershipOrigin" ADD VALUE 'FEDERATED_INSTITUTION';

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "account_mode" "AccountMode" NOT NULL DEFAULT 'INDIVIDUAL',
ADD COLUMN     "corporate_institution_id" TEXT;

-- CreateTable
CREATE TABLE "institution_domain_evidence" (
    "id" TEXT NOT NULL,
    "institution_id" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "kind" "InstitutionDomainEvidenceKind" NOT NULL,
    "source_id" TEXT NOT NULL,
    "source_version" TEXT,
    "original_value" TEXT NOT NULL,
    "fingerprint" TEXT NOT NULL,
    "observed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_current" BOOLEAN NOT NULL DEFAULT true,
    "reviewed_by_id" TEXT,
    "reviewed_at" TIMESTAMP(3),

    CONSTRAINT "institution_domain_evidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "institution_domain_candidates" (
    "id" TEXT NOT NULL,
    "institution_id" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "status" "InstitutionDomainCandidateStatus" NOT NULL,
    "reason_codes" TEXT[],
    "evidence_count" INTEGER NOT NULL DEFAULT 0,
    "evaluated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "institution_domain_candidates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "institution_domain_bindings" (
    "id" TEXT NOT NULL,
    "institution_id" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "status" "InstitutionDomainBindingStatus" NOT NULL DEFAULT 'ACTIVE',
    "evidence_ids" TEXT[],
    "activated_by_id" TEXT,
    "activated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "review_required_at" TIMESTAMP(3),

    CONSTRAINT "institution_domain_bindings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "moodle_instances" (
    "id" TEXT NOT NULL,
    "institution_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "canonical_url" TEXT NOT NULL,
    "version" TEXT,
    "status" "MoodleInstanceStatus" NOT NULL DEFAULT 'DISABLED',
    "auth_mode" "MoodleAuthMode" NOT NULL DEFAULT 'LINK_ONLY',
    "academic_scope" "MoodleAcademicScope" NOT NULL DEFAULT 'SHARED',
    "capabilities" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "moodle_instances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "moodle_user_connections" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "institution_id" TEXT NOT NULL,
    "instance_id" TEXT NOT NULL,
    "secret_id" TEXT,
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

    CONSTRAINT "moodle_user_connections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "moodle_courses" (
    "id" TEXT NOT NULL,
    "instance_id" TEXT NOT NULL,
    "connection_id" TEXT NOT NULL,
    "remote_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "short_name" TEXT,
    "canonical_url" TEXT,
    "is_available" BOOLEAN NOT NULL DEFAULT true,
    "last_seen_at" TIMESTAMP(3),
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "moodle_courses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "moodle_course_program_links" (
    "id" TEXT NOT NULL,
    "course_id" TEXT NOT NULL,
    "program_id" TEXT NOT NULL,
    "linked_by_id" TEXT NOT NULL,
    "linked_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "moodle_course_program_links_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "institution_domain_evidence_domain_is_current_idx" ON "institution_domain_evidence"("domain", "is_current");

-- CreateIndex
CREATE INDEX "institution_domain_evidence_institution_id_observed_at_idx" ON "institution_domain_evidence"("institution_id", "observed_at");

-- CreateIndex
CREATE UNIQUE INDEX "institution_domain_evidence_institution_id_domain_kind_fing_key" ON "institution_domain_evidence"("institution_id", "domain", "kind", "fingerprint");

-- CreateIndex
CREATE INDEX "institution_domain_candidates_domain_status_idx" ON "institution_domain_candidates"("domain", "status");

-- CreateIndex
CREATE UNIQUE INDEX "institution_domain_candidates_institution_id_domain_key" ON "institution_domain_candidates"("institution_id", "domain");

-- CreateIndex
CREATE UNIQUE INDEX "institution_domain_bindings_domain_key" ON "institution_domain_bindings"("domain");

-- CreateIndex
CREATE INDEX "institution_domain_bindings_institution_id_status_idx" ON "institution_domain_bindings"("institution_id", "status");

-- CreateIndex
CREATE INDEX "moodle_instances_institution_id_status_idx" ON "moodle_instances"("institution_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "moodle_instances_institution_id_canonical_url_key" ON "moodle_instances"("institution_id", "canonical_url");

-- CreateIndex
CREATE UNIQUE INDEX "moodle_user_connections_secret_id_key" ON "moodle_user_connections"("secret_id");

-- CreateIndex
CREATE INDEX "moodle_user_connections_user_id_institution_id_status_idx" ON "moodle_user_connections"("user_id", "institution_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "moodle_user_connections_user_id_instance_id_key" ON "moodle_user_connections"("user_id", "instance_id");

-- CreateIndex
CREATE INDEX "moodle_courses_instance_id_is_available_idx" ON "moodle_courses"("instance_id", "is_available");

-- CreateIndex
CREATE UNIQUE INDEX "moodle_courses_connection_id_remote_id_key" ON "moodle_courses"("connection_id", "remote_id");

-- CreateIndex
CREATE INDEX "moodle_course_program_links_program_id_idx" ON "moodle_course_program_links"("program_id");

-- CreateIndex
CREATE UNIQUE INDEX "moodle_course_program_links_course_id_program_id_key" ON "moodle_course_program_links"("course_id", "program_id");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_corporate_institution_id_fkey" FOREIGN KEY ("corporate_institution_id") REFERENCES "institutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_domain_evidence" ADD CONSTRAINT "institution_domain_evidence_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "institutions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_domain_evidence" ADD CONSTRAINT "institution_domain_evidence_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_domain_candidates" ADD CONSTRAINT "institution_domain_candidates_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "institutions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_domain_bindings" ADD CONSTRAINT "institution_domain_bindings_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "institutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_domain_bindings" ADD CONSTRAINT "institution_domain_bindings_activated_by_id_fkey" FOREIGN KEY ("activated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moodle_instances" ADD CONSTRAINT "moodle_instances_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "institutions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moodle_user_connections" ADD CONSTRAINT "moodle_user_connections_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moodle_user_connections" ADD CONSTRAINT "moodle_user_connections_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "institutions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moodle_user_connections" ADD CONSTRAINT "moodle_user_connections_instance_id_fkey" FOREIGN KEY ("instance_id") REFERENCES "moodle_instances"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moodle_user_connections" ADD CONSTRAINT "moodle_user_connections_secret_id_fkey" FOREIGN KEY ("secret_id") REFERENCES "secret_envelopes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moodle_courses" ADD CONSTRAINT "moodle_courses_instance_id_fkey" FOREIGN KEY ("instance_id") REFERENCES "moodle_instances"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moodle_courses" ADD CONSTRAINT "moodle_courses_connection_id_fkey" FOREIGN KEY ("connection_id") REFERENCES "moodle_user_connections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moodle_course_program_links" ADD CONSTRAINT "moodle_course_program_links_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "moodle_courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moodle_course_program_links" ADD CONSTRAINT "moodle_course_program_links_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "academic_program_catalog"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moodle_course_program_links" ADD CONSTRAINT "moodle_course_program_links_linked_by_id_fkey" FOREIGN KEY ("linked_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
