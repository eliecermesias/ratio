CREATE OR REPLACE FUNCTION enforce_single_non_teaching_security_profile()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  non_teaching_count integer;
BEGIN
  IF NEW.status = 'ACTIVE' THEN
    SELECT COUNT(*)
      INTO non_teaching_count
      FROM user_security_profile_assignments assignment
      JOIN security_profiles profile ON profile."Id" = assignment."SecurityProfile_Id"
      JOIN profile_responsibilities profile_responsibility ON profile_responsibility."SecurityProfile_Id" = profile."Id"
      JOIN institutional_responsibilities responsibility ON responsibility."Id" = profile_responsibility."InstitutionalResponsibility_Id"
      WHERE assignment."User_Id" = NEW."User_Id"
        AND assignment."Institution_Id" = NEW."Institution_Id"
        AND assignment.status = 'ACTIVE'
        AND responsibility.code <> 'DOCENTE'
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

DROP TRIGGER IF EXISTS trg_single_non_teaching_security_profile ON user_security_profile_assignments;
CREATE CONSTRAINT TRIGGER trg_single_non_teaching_security_profile
AFTER INSERT OR UPDATE OF "User_Id", "Institution_Id", "SecurityProfile_Id", status
ON user_security_profile_assignments
DEFERRABLE INITIALLY IMMEDIATE
FOR EACH ROW
EXECUTE FUNCTION enforce_single_non_teaching_security_profile();
