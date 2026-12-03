CREATE TYPE "UserInterfaceDensity" AS ENUM ('COMFORTABLE', 'COMPACT');
CREATE TYPE "AiProviderKind" AS ENUM ('MICROSOFT_COPILOT', 'GOOGLE_GEMINI', 'OPENAI', 'ANTHROPIC_CLAUDE', 'DEEPSEEK', 'RATIO_MANAGED');
CREATE TYPE "AiConnectionAuthMethod" AS ENUM ('OAUTH_DELEGATED', 'API_KEY');
CREATE TYPE "AiConnectionStatus" AS ENUM ('PENDING', 'AVAILABLE', 'EXPIRED', 'REVOKED', 'ERROR');

ALTER TABLE "users"
  ADD COLUMN "default_ai_connection_id" TEXT,
  ADD COLUMN "fallback_ai_connection_id" TEXT;

CREATE TABLE "user_preferences" (
  "user_id" TEXT NOT NULL,
  "locale" TEXT NOT NULL DEFAULT 'es-CO',
  "timezone" TEXT NOT NULL DEFAULT 'America/Bogota',
  "high_contrast" BOOLEAN NOT NULL DEFAULT false,
  "reduced_motion" BOOLEAN NOT NULL DEFAULT false,
  "density" "UserInterfaceDensity" NOT NULL DEFAULT 'COMFORTABLE',
  "notification_preferences" JSONB NOT NULL DEFAULT '{}',
  "preferred_institution_id" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "user_preferences_pkey" PRIMARY KEY ("user_id")
);

CREATE TABLE "ai_provider_definitions" (
  "id" TEXT NOT NULL,
  "kind" "AiProviderKind" NOT NULL,
  "display_name" TEXT NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT false,
  "supported_auth_methods" TEXT[],
  "capabilities" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ai_provider_definitions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "secret_envelopes" (
  "id" TEXT NOT NULL,
  "owner_id" TEXT NOT NULL,
  "purpose" TEXT NOT NULL,
  "ciphertext" BYTEA NOT NULL,
  "iv" BYTEA NOT NULL,
  "auth_tag" BYTEA NOT NULL,
  "key_version" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "secret_envelopes_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "user_ai_connections" (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "provider_definition_id" TEXT NOT NULL,
  "secret_id" TEXT,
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
  CONSTRAINT "user_ai_connections_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "users_default_ai_connection_id_key" ON "users"("default_ai_connection_id");
CREATE UNIQUE INDEX "users_fallback_ai_connection_id_key" ON "users"("fallback_ai_connection_id");
CREATE INDEX "user_preferences_preferred_institution_id_idx" ON "user_preferences"("preferred_institution_id");
CREATE UNIQUE INDEX "ai_provider_definitions_kind_key" ON "ai_provider_definitions"("kind");
CREATE INDEX "secret_envelopes_owner_id_purpose_idx" ON "secret_envelopes"("owner_id", "purpose");
CREATE UNIQUE INDEX "user_ai_connections_secret_id_key" ON "user_ai_connections"("secret_id");
CREATE UNIQUE INDEX "user_ai_connections_user_id_provider_definition_id_key" ON "user_ai_connections"("user_id", "provider_definition_id");
CREATE INDEX "user_ai_connections_user_id_status_idx" ON "user_ai_connections"("user_id", "status");

ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_preferred_institution_id_fkey" FOREIGN KEY ("preferred_institution_id") REFERENCES "institutions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "secret_envelopes" ADD CONSTRAINT "secret_envelopes_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "user_ai_connections" ADD CONSTRAINT "user_ai_connections_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "user_ai_connections" ADD CONSTRAINT "user_ai_connections_provider_definition_id_fkey" FOREIGN KEY ("provider_definition_id") REFERENCES "ai_provider_definitions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "user_ai_connections" ADD CONSTRAINT "user_ai_connections_secret_id_fkey" FOREIGN KEY ("secret_id") REFERENCES "secret_envelopes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "users" ADD CONSTRAINT "users_default_ai_connection_id_fkey" FOREIGN KEY ("default_ai_connection_id") REFERENCES "user_ai_connections"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "users" ADD CONSTRAINT "users_fallback_ai_connection_id_fkey" FOREIGN KEY ("fallback_ai_connection_id") REFERENCES "user_ai_connections"("id") ON DELETE SET NULL ON UPDATE CASCADE;
