-- CreateEnum
CREATE TYPE "MfaMethod" AS ENUM ('TOTP', 'PASSKEY');

-- CreateEnum
CREATE TYPE "MfaFactorStatus" AS ENUM ('PENDING', 'ENABLED', 'REVOKED');

-- AlterTable
ALTER TABLE "user_auth_sessions" ADD COLUMN     "recent_auth_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "deactivated_at" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "user_mfa_factors" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "method" "MfaMethod" NOT NULL DEFAULT 'TOTP',
    "status" "MfaFactorStatus" NOT NULL DEFAULT 'PENDING',
    "secret_id" TEXT,
    "credential_id" TEXT,
    "public_key" BYTEA,
    "sign_count" INTEGER NOT NULL DEFAULT 0,
    "enabled_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_mfa_factors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_mfa_recovery_codes" (
    "id" TEXT NOT NULL,
    "factor_id" TEXT NOT NULL,
    "code_hash" TEXT NOT NULL,
    "consumed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_mfa_recovery_codes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "personal_data_exports" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "downloaded_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "personal_data_exports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_mfa_factors_user_id_key" ON "user_mfa_factors"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_mfa_factors_secret_id_key" ON "user_mfa_factors"("secret_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_mfa_factors_credential_id_key" ON "user_mfa_factors"("credential_id");

-- CreateIndex
CREATE INDEX "user_mfa_factors_user_id_status_idx" ON "user_mfa_factors"("user_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "user_mfa_recovery_codes_code_hash_key" ON "user_mfa_recovery_codes"("code_hash");

-- CreateIndex
CREATE INDEX "user_mfa_recovery_codes_factor_id_consumed_at_idx" ON "user_mfa_recovery_codes"("factor_id", "consumed_at");

-- CreateIndex
CREATE UNIQUE INDEX "personal_data_exports_token_hash_key" ON "personal_data_exports"("token_hash");

-- CreateIndex
CREATE INDEX "personal_data_exports_user_id_expires_at_idx" ON "personal_data_exports"("user_id", "expires_at");

-- AddForeignKey
ALTER TABLE "user_mfa_factors" ADD CONSTRAINT "user_mfa_factors_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_mfa_factors" ADD CONSTRAINT "user_mfa_factors_secret_id_fkey" FOREIGN KEY ("secret_id") REFERENCES "secret_envelopes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_mfa_recovery_codes" ADD CONSTRAINT "user_mfa_recovery_codes_factor_id_fkey" FOREIGN KEY ("factor_id") REFERENCES "user_mfa_factors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personal_data_exports" ADD CONSTRAINT "personal_data_exports_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
