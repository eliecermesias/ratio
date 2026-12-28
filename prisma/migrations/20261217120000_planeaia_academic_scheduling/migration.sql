CREATE TYPE "PlaneaIAAvailabilityStatus" AS ENUM ('ACTIVE', 'ARCHIVED');
CREATE TYPE "PlaneaIAAvailabilityExceptionKind" AS ENUM ('HOLIDAY', 'ABSENCE', 'BLOCK');
CREATE TYPE "PlaneaIAScheduleStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'CANCELLED');
CREATE TYPE "PlaneaIAScheduleOccurrenceStatus" AS ENUM ('SCHEDULED', 'CANCELLED');

CREATE TABLE "planeaia_teacher_availability_rules" (
  "Id" SERIAL NOT NULL,
  "Institution_Id" INTEGER NOT NULL,
  "Teacher_User_Id" INTEGER NOT NULL,
  "AcademicPeriod_Id" INTEGER NOT NULL,
  "day_of_week" INTEGER NOT NULL,
  "start_minute" INTEGER NOT NULL,
  "end_minute" INTEGER NOT NULL,
  "starts_on" DATE NOT NULL,
  "ends_on" DATE NOT NULL,
  "time_zone" TEXT NOT NULL,
  "status" "PlaneaIAAvailabilityStatus" NOT NULL DEFAULT 'ACTIVE',
  "CreatedBy_User_Id" INTEGER NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "planeaia_teacher_availability_rules_pkey" PRIMARY KEY ("Id")
);

CREATE TABLE "planeaia_teacher_availability_exceptions" (
  "Id" SERIAL NOT NULL,
  "Institution_Id" INTEGER NOT NULL,
  "Teacher_User_Id" INTEGER NOT NULL,
  "PlaneaIATeacherAvailabilityRule_Id" INTEGER,
  "AcademicPeriod_Id" INTEGER NOT NULL,
  "exception_date" DATE NOT NULL,
  "kind" "PlaneaIAAvailabilityExceptionKind" NOT NULL,
  "reason" TEXT NOT NULL,
  "CreatedBy_User_Id" INTEGER NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "planeaia_teacher_availability_exceptions_pkey" PRIMARY KEY ("Id")
);

CREATE TABLE "planeaia_schedules" (
  "Id" SERIAL NOT NULL,
  "Institution_Id" INTEGER NOT NULL,
  "AcademicProgramCatalogEntry_Id" INTEGER NOT NULL,
  "AcademicCourseCatalog_Id" INTEGER NOT NULL,
  "AcademicPeriod_Id" INTEGER NOT NULL,
  "TeachingAssignment_Id" INTEGER,
  "Teacher_User_Id" INTEGER NOT NULL,
  "group_code" TEXT,
  "day_of_week" INTEGER NOT NULL,
  "start_minute" INTEGER NOT NULL,
  "end_minute" INTEGER NOT NULL,
  "recurrence_starts_on" DATE NOT NULL,
  "recurrence_ends_on" DATE NOT NULL,
  "time_zone" TEXT NOT NULL,
  "modality" TEXT NOT NULL,
  "location_label" TEXT,
  "resource_label" TEXT,
  "status" "PlaneaIAScheduleStatus" NOT NULL DEFAULT 'DRAFT',
  "exception_reason" TEXT,
  "exception_evidence" TEXT,
  "AssignedBy_User_Id" INTEGER NOT NULL,
  "published_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "planeaia_schedules_pkey" PRIMARY KEY ("Id")
);

CREATE TABLE "planeaia_schedule_occurrences" (
  "Id" SERIAL NOT NULL,
  "Institution_Id" INTEGER NOT NULL,
  "PlaneaIASchedule_Id" INTEGER NOT NULL,
  "occurrence_date" DATE NOT NULL,
  "starts_at" TIMESTAMP(3) NOT NULL,
  "ends_at" TIMESTAMP(3) NOT NULL,
  "status" "PlaneaIAScheduleOccurrenceStatus" NOT NULL DEFAULT 'SCHEDULED',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "planeaia_schedule_occurrences_pkey" PRIMARY KEY ("Id")
);

CREATE INDEX "planeaia_teacher_availability_rules_Institution_Period_Teacher_Day_idx"
  ON "planeaia_teacher_availability_rules"("Institution_Id", "AcademicPeriod_Id", "Teacher_User_Id", "day_of_week", "start_minute");
CREATE INDEX "planeaia_teacher_availability_rules_Teacher_Range_Status_idx"
  ON "planeaia_teacher_availability_rules"("Teacher_User_Id", "starts_on", "ends_on", "status");
CREATE UNIQUE INDEX "planeaia_teacher_availability_exceptions_Institution_Teacher_Date_Rule_key"
  ON "planeaia_teacher_availability_exceptions"("Institution_Id", "Teacher_User_Id", "exception_date", "PlaneaIATeacherAvailabilityRule_Id");
CREATE INDEX "planeaia_teacher_availability_exceptions_Institution_Period_Teacher_Date_idx"
  ON "planeaia_teacher_availability_exceptions"("Institution_Id", "AcademicPeriod_Id", "Teacher_User_Id", "exception_date");
CREATE INDEX "planeaia_schedules_Institution_Period_Teacher_Range_idx"
  ON "planeaia_schedules"("Institution_Id", "AcademicPeriod_Id", "Teacher_User_Id", "recurrence_starts_on", "recurrence_ends_on");
CREATE INDEX "planeaia_schedules_Institution_Course_Group_Status_idx"
  ON "planeaia_schedules"("Institution_Id", "AcademicCourseCatalog_Id", "group_code", "status");
CREATE INDEX "planeaia_schedules_Institution_Day_Time_Status_idx"
  ON "planeaia_schedules"("Institution_Id", "day_of_week", "start_minute", "end_minute", "status");
CREATE UNIQUE INDEX "planeaia_schedule_occurrences_Schedule_Date_key"
  ON "planeaia_schedule_occurrences"("PlaneaIASchedule_Id", "occurrence_date");
CREATE INDEX "planeaia_schedule_occurrences_Institution_Date_Range_Status_idx"
  ON "planeaia_schedule_occurrences"("Institution_Id", "occurrence_date", "starts_at", "ends_at", "status");

ALTER TABLE "planeaia_teacher_availability_rules"
  ADD CONSTRAINT "planeaia_teacher_availability_rules_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_teacher_availability_rules_Teacher_User_Id_fkey" FOREIGN KEY ("Teacher_User_Id") REFERENCES "users"("Id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_teacher_availability_rules_AcademicPeriod_Id_fkey" FOREIGN KEY ("AcademicPeriod_Id") REFERENCES "academic_periods"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_teacher_availability_rules_CreatedBy_User_Id_fkey" FOREIGN KEY ("CreatedBy_User_Id") REFERENCES "users"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "planeaia_teacher_availability_exceptions"
  ADD CONSTRAINT "planeaia_teacher_availability_exceptions_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_teacher_availability_exceptions_Teacher_User_Id_fkey" FOREIGN KEY ("Teacher_User_Id") REFERENCES "users"("Id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_teacher_availability_exceptions_PlaneaIATeacherAvailabilityRule_Id_fkey" FOREIGN KEY ("PlaneaIATeacherAvailabilityRule_Id") REFERENCES "planeaia_teacher_availability_rules"("Id") ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_teacher_availability_exceptions_AcademicPeriod_Id_fkey" FOREIGN KEY ("AcademicPeriod_Id") REFERENCES "academic_periods"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_teacher_availability_exceptions_CreatedBy_User_Id_fkey" FOREIGN KEY ("CreatedBy_User_Id") REFERENCES "users"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "planeaia_schedules"
  ADD CONSTRAINT "planeaia_schedules_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_schedules_AcademicProgramCatalogEntry_Id_fkey" FOREIGN KEY ("AcademicProgramCatalogEntry_Id") REFERENCES "academic_program_catalog"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_schedules_AcademicCourseCatalog_Id_fkey" FOREIGN KEY ("AcademicCourseCatalog_Id") REFERENCES "academic_course_catalog"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_schedules_AcademicPeriod_Id_fkey" FOREIGN KEY ("AcademicPeriod_Id") REFERENCES "academic_periods"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_schedules_TeachingAssignment_Id_fkey" FOREIGN KEY ("TeachingAssignment_Id") REFERENCES "teaching_assignments"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_schedules_Teacher_User_Id_fkey" FOREIGN KEY ("Teacher_User_Id") REFERENCES "users"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_schedules_AssignedBy_User_Id_fkey" FOREIGN KEY ("AssignedBy_User_Id") REFERENCES "users"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "planeaia_schedule_occurrences"
  ADD CONSTRAINT "planeaia_schedule_occurrences_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_schedule_occurrences_PlaneaIASchedule_Id_fkey" FOREIGN KEY ("PlaneaIASchedule_Id") REFERENCES "planeaia_schedules"("Id") ON DELETE CASCADE ON UPDATE CASCADE;
