CREATE TYPE "AcademicPeriodStatus" AS ENUM ('PLANNED', 'OPEN', 'CLOSED', 'ARCHIVED');

CREATE TABLE "academic_periods" (
  "Id" SERIAL NOT NULL,
  "Institution_Id" INTEGER NOT NULL,
  "period_code" TEXT NOT NULL,
  "period_name" TEXT NOT NULL,
  "starts_at" DATE NOT NULL,
  "ends_at" DATE NOT NULL,
  "status" "AcademicPeriodStatus" NOT NULL DEFAULT 'PLANNED',
  "is_current" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "academic_periods_pkey" PRIMARY KEY ("Id")
);

CREATE UNIQUE INDEX "academic_periods_Institution_Id_period_code_key" ON "academic_periods"("Institution_Id", "period_code");
CREATE INDEX "academic_periods_Institution_Id_starts_at_idx" ON "academic_periods"("Institution_Id", "starts_at");
CREATE INDEX "academic_periods_Institution_Id_status_idx" ON "academic_periods"("Institution_Id", "status");
ALTER TABLE "academic_periods" ADD CONSTRAINT "academic_periods_institution_fk" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE CASCADE ON UPDATE CASCADE;
