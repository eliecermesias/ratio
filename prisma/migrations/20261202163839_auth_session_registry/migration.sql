-- CreateTable
CREATE TABLE "user_auth_sessions" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_activity_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "revoked_at" TIMESTAMP(3),

    CONSTRAINT "user_auth_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_auth_sessions_session_id_key" ON "user_auth_sessions"("session_id");

-- CreateIndex
CREATE INDEX "user_auth_sessions_user_id_revoked_at_expires_at_idx" ON "user_auth_sessions"("user_id", "revoked_at", "expires_at");

-- AddForeignKey
ALTER TABLE "user_auth_sessions" ADD CONSTRAINT "user_auth_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
