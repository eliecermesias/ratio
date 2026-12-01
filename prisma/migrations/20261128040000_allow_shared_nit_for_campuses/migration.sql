-- A legal entity can operate multiple SNIES-identified campuses under one NIT.
DROP INDEX "institutions_nit_key";

CREATE INDEX "institutions_nit_idx" ON "institutions"("nit");
