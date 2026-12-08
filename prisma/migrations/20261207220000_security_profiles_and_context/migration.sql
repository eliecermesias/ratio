-- Security profiles and normalized responsibility permissions.
CREATE TYPE "SecurityProfileType" AS ENUM ('PLATFORM', 'INSTITUTIONAL');
CREATE TYPE "SecurityProfileStatus" AS ENUM ('ACTIVE', 'INACTIVE');

CREATE TABLE "security_profiles" (
  "Id" SERIAL NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "type" "SecurityProfileType" NOT NULL DEFAULT 'INSTITUTIONAL',
  "Institution_Id" INTEGER,
  "status" "SecurityProfileStatus" NOT NULL DEFAULT 'ACTIVE',
  "CreatedBy_User_Id" INTEGER,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "security_profiles_pkey" PRIMARY KEY ("Id")
);

CREATE TABLE "profile_responsibilities" (
  "Id" SERIAL NOT NULL,
  "SecurityProfile_Id" INTEGER NOT NULL,
  "InstitutionalResponsibility_Id" INTEGER NOT NULL,
  CONSTRAINT "profile_responsibilities_pkey" PRIMARY KEY ("Id")
);

CREATE TABLE "responsibility_permissions" (
  "Id" SERIAL NOT NULL,
  "InstitutionalResponsibility_Id" INTEGER NOT NULL,
  "Permission_Id" INTEGER NOT NULL,
  CONSTRAINT "responsibility_permissions_pkey" PRIMARY KEY ("Id")
);

CREATE TABLE "user_security_profile_assignments" (
  "Id" SERIAL NOT NULL,
  "User_Id" INTEGER NOT NULL,
  "SecurityProfile_Id" INTEGER NOT NULL,
  "Institution_Id" INTEGER,
  "scopeType" "ResponsibilityScopeType",
  "scope_id" INTEGER,
  "starts_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "ends_at" TIMESTAMP(3),
  "status" "ResponsibilityAssignmentStatus" NOT NULL DEFAULT 'ACTIVE',
  "AssignedBy_User_Id" INTEGER NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "user_security_profile_assignments_pkey" PRIMARY KEY ("Id")
);

CREATE UNIQUE INDEX "security_profiles_code_key" ON "security_profiles"("code");
CREATE INDEX "security_profiles_Institution_Id_status_idx" ON "security_profiles"("Institution_Id", "status");
CREATE INDEX "security_profiles_type_status_idx" ON "security_profiles"("type", "status");
CREATE UNIQUE INDEX "profile_responsibilities_SecurityProfile_Id_InstitutionalResponsibility_Id_key" ON "profile_responsibilities"("SecurityProfile_Id", "InstitutionalResponsibility_Id");
CREATE INDEX "profile_responsibilities_InstitutionalResponsibility_Id_idx" ON "profile_responsibilities"("InstitutionalResponsibility_Id");
CREATE UNIQUE INDEX "responsibility_permissions_InstitutionalResponsibility_Id_Permission_Id_key" ON "responsibility_permissions"("InstitutionalResponsibility_Id", "Permission_Id");
CREATE INDEX "responsibility_permissions_Permission_Id_idx" ON "responsibility_permissions"("Permission_Id");
CREATE INDEX "user_security_profile_assignments_User_Id_Institution_Id_status_starts_at_ends_at_idx" ON "user_security_profile_assignments"("User_Id", "Institution_Id", "status", "starts_at", "ends_at");
CREATE INDEX "user_security_profile_assignments_SecurityProfile_Id_status_idx" ON "user_security_profile_assignments"("SecurityProfile_Id", "status");
CREATE INDEX "user_security_profile_assignments_Institution_Id_scopeType_scope_id_status_idx" ON "user_security_profile_assignments"("Institution_Id", "scopeType", "scope_id", "status");

ALTER TABLE "security_profiles" ADD CONSTRAINT "security_profiles_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "security_profiles" ADD CONSTRAINT "security_profiles_CreatedBy_User_Id_fkey" FOREIGN KEY ("CreatedBy_User_Id") REFERENCES "users"("Id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "profile_responsibilities" ADD CONSTRAINT "profile_responsibilities_SecurityProfile_Id_fkey" FOREIGN KEY ("SecurityProfile_Id") REFERENCES "security_profiles"("Id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "profile_responsibilities" ADD CONSTRAINT "profile_responsibilities_InstitutionalResponsibility_Id_fkey" FOREIGN KEY ("InstitutionalResponsibility_Id") REFERENCES "institutional_responsibilities"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "responsibility_permissions" ADD CONSTRAINT "responsibility_permissions_InstitutionalResponsibility_Id_fkey" FOREIGN KEY ("InstitutionalResponsibility_Id") REFERENCES "institutional_responsibilities"("Id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "responsibility_permissions" ADD CONSTRAINT "responsibility_permissions_Permission_Id_fkey" FOREIGN KEY ("Permission_Id") REFERENCES "permissions"("Id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "user_security_profile_assignments" ADD CONSTRAINT "user_security_profile_assignments_User_Id_fkey" FOREIGN KEY ("User_Id") REFERENCES "users"("Id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "user_security_profile_assignments" ADD CONSTRAINT "user_security_profile_assignments_SecurityProfile_Id_fkey" FOREIGN KEY ("SecurityProfile_Id") REFERENCES "security_profiles"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "user_security_profile_assignments" ADD CONSTRAINT "user_security_profile_assignments_Institution_Id_fkey" FOREIGN KEY ("Institution_Id") REFERENCES "institutions"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "user_security_profile_assignments" ADD CONSTRAINT "user_security_profile_assignments_AssignedBy_User_Id_fkey" FOREIGN KEY ("AssignedBy_User_Id") REFERENCES "users"("Id") ON DELETE RESTRICT ON UPDATE CASCADE;
