ALTER TABLE "user_profiles" ADD COLUMN "document_number" TEXT;
CREATE INDEX "user_profiles_document_number_idx" ON "user_profiles"("document_number");
