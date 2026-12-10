DROP INDEX IF EXISTS "user_security_profile_assignment_active_unique";
DROP INDEX IF EXISTS "user_security_profile_assignment_active_global_unique";

CREATE UNIQUE INDEX "user_security_profile_assignment_active_unique"
ON user_security_profile_assignments ("User_Id", "SecurityProfile_Id", COALESCE("Institution_Id", 0))
WHERE status = 'ACTIVE';
