-- A global profile may be assigned repeatedly when its scope changes (for
-- example, the same Director profile for more than one program). The exact
-- user/profile/institution/scope combination must still be unique while active.
DROP INDEX IF EXISTS "user_security_profile_assignment_active_unique";

CREATE UNIQUE INDEX "user_security_profile_assignment_active_unique"
ON user_security_profile_assignments (
  "User_Id",
  "SecurityProfile_Id",
  COALESCE("Institution_Id", 0),
  "scopeType",
  COALESCE(scope_id, 0)
)
WHERE status = 'ACTIVE' AND "scopeType" IS NOT NULL;

CREATE UNIQUE INDEX "user_security_profile_assignment_active_global_unique"
ON user_security_profile_assignments (
  "User_Id",
  "SecurityProfile_Id",
  COALESCE("Institution_Id", 0),
  COALESCE(scope_id, 0)
)
WHERE status = 'ACTIVE' AND "scopeType" IS NULL;

-- The one-non-teaching-profile rule is about profile types, not assignment
-- rows. A user can therefore have the same non-teaching profile in multiple
-- faculty/program scopes without being rejected as if they had two profiles.
CREATE OR REPLACE FUNCTION enforce_single_non_teaching_security_profile()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  non_teaching_count integer;
BEGIN
  IF NEW.status = 'ACTIVE' THEN
    SELECT COUNT(DISTINCT assignment."SecurityProfile_Id")
      INTO non_teaching_count
      FROM user_security_profile_assignments assignment
      JOIN security_profiles profile ON profile."Id" = assignment."SecurityProfile_Id"
      JOIN profile_responsibilities profile_responsibility ON profile_responsibility."SecurityProfile_Id" = profile."Id"
      JOIN institutional_responsibilities responsibility ON responsibility."Id" = profile_responsibility."InstitutionalResponsibility_Id"
      WHERE assignment."User_Id" = NEW."User_Id"
        AND assignment."Institution_Id" = NEW."Institution_Id"
        AND assignment.status = 'ACTIVE'
        AND responsibility.code <> 'DOCENTE'
        AND assignment."SecurityProfile_Id" <> NEW."SecurityProfile_Id"
        AND assignment."Id" <> COALESCE(NEW."Id", -1);

    IF EXISTS (
      SELECT 1
        FROM profile_responsibilities profile_responsibility
        JOIN institutional_responsibilities responsibility ON responsibility."Id" = profile_responsibility."InstitutionalResponsibility_Id"
        WHERE profile_responsibility."SecurityProfile_Id" = NEW."SecurityProfile_Id"
          AND responsibility.code <> 'DOCENTE'
    ) AND non_teaching_count > 0 THEN
      RAISE EXCEPTION 'A user cannot have more than one active non-teaching security profile in an institution';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
