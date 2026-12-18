CREATE TYPE "PlaneaIATeacherDedicationType" AS ENUM ('TC', 'MT', 'HC');

ALTER TABLE "planeaia_teacher_availability_rules"
ADD COLUMN "dedication_type" "PlaneaIATeacherDedicationType" NOT NULL DEFAULT 'HC';
