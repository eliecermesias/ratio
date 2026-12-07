CREATE TYPE "CurriculumDependencyType" AS ENUM ('PREREQUISITE', 'COREQUISITE');
ALTER TABLE "curriculum_prerequisites" ADD COLUMN "dependency_type" "CurriculumDependencyType" NOT NULL DEFAULT 'PREREQUISITE';
