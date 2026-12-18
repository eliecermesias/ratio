ALTER TYPE "PlaneaIAResourceCategory" ADD VALUE 'LABORATORY';
ALTER TYPE "PlaneaIAResourceCategory" ADD VALUE 'AUDIOVISUAL';
CREATE TYPE "PlaneaIASpaceType" AS ENUM ('CLASSROOM', 'LABORATORY');
CREATE TYPE "PlaneaIASpaceStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'MAINTENANCE');

CREATE TABLE "planeaia_spaces" (
  "Id" SERIAL NOT NULL,
  "Institution_Id" INTEGER NOT NULL,
  "code" TEXT,
  "name" TEXT NOT NULL,
  "type" "PlaneaIASpaceType" NOT NULL,
  "capacity" INTEGER,
  "location_label" TEXT,
  "status" "PlaneaIASpaceStatus" NOT NULL DEFAULT 'ACTIVE',
  "metadata" JSONB NOT NULL DEFAULT '{}',
  "CreatedBy_User_Id" INTEGER NOT NULL,
  "UpdatedBy_User_Id" INTEGER,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "planeaia_spaces_pkey" PRIMARY KEY ("Id")
);

ALTER TABLE "planeaia_schedules" ADD COLUMN "PlaneaIA_Space_Id" INTEGER;

CREATE UNIQUE INDEX "planeaia_spaces_Institution_Name_key" ON "planeaia_spaces"("Institution_Id", "name");
CREATE UNIQUE INDEX "planeaia_spaces_Institution_Code_key" ON "planeaia_spaces"("Institution_Id", "code");
CREATE INDEX "planeaia_spaces_Institution_Type_Status_idx" ON "planeaia_spaces"("Institution_Id", "type", "status");
CREATE INDEX "planeaia_schedules_Institution_Space_Range_idx" ON "planeaia_schedules"("Institution_Id", "PlaneaIA_Space_Id", "recurrence_starts_on", "recurrence_ends_on");

ALTER TABLE "planeaia_spaces"
  ADD CONSTRAINT "planeaia_spaces_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_spaces_CreatedBy_User_Id_fkey" FOREIGN KEY ("CreatedBy_User_Id") REFERENCES "users"("Id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "planeaia_spaces_UpdatedBy_User_Id_fkey" FOREIGN KEY ("UpdatedBy_User_Id") REFERENCES "users"("Id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "planeaia_schedules"
  ADD CONSTRAINT "planeaia_schedules_PlaneaIA_Space_Id_fkey" FOREIGN KEY ("PlaneaIA_Space_Id") REFERENCES "planeaia_spaces"("Id") ON DELETE SET NULL ON UPDATE CASCADE;
