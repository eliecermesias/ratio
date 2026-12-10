-- Keep one institutional profile catalog shared by every IES.
-- Existing test profiles are merged into the canonical profile by responsibility.
DO $$
DECLARE
  item RECORD;
  target_id INTEGER;
BEGIN
  FOR item IN
    SELECT * FROM (VALUES
      ('RECTOR', 'Rector', 'Responsabilidad institucional de rectoría.', 'RECTOR'),
      ('VICERRECTOR_ACADEMICO', 'Vicerrector', 'Responsabilidad institucional de vicerrectoría académica.', 'VICERRECTOR_ACADEMICO'),
      ('DECANO', 'Decano', 'Responsabilidad institucional de decanatura.', 'DECANO'),
      ('DIRECTOR_PROGRAMA', 'Director de programa', 'Responsabilidad institucional de dirección de programa.', 'DIRECTOR_PROGRAMA'),
      ('DOCENTE', 'Docente', 'Perfil docente común. La dedicación se gestiona en PlaneIA.', 'DOCENTE')
    ) AS profiles(code, name, description, responsibility_code)
  LOOP
    INSERT INTO security_profiles (code, name, description, type, "Institution_Id", status, created_at, updated_at)
    VALUES (item.code, item.name, item.description, 'INSTITUTIONAL', NULL, 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, type = 'INSTITUTIONAL', "Institution_Id" = NULL, status = 'ACTIVE', updated_at = CURRENT_TIMESTAMP;
    SELECT "Id" INTO target_id FROM security_profiles WHERE code = item.code;
    INSERT INTO profile_responsibilities ("SecurityProfile_Id", "InstitutionalResponsibility_Id")
    SELECT target_id, "Id" FROM institutional_responsibilities WHERE code = item.responsibility_code
    ON CONFLICT ("SecurityProfile_Id", "InstitutionalResponsibility_Id") DO NOTHING;
    INSERT INTO profile_responsibilities ("SecurityProfile_Id", "InstitutionalResponsibility_Id")
    SELECT target_id, old_link."InstitutionalResponsibility_Id"
    FROM security_profiles old_profile
    JOIN profile_responsibilities old_link ON old_link."SecurityProfile_Id" = old_profile."Id"
    WHERE old_profile.code LIKE 'TEST_%' || item.responsibility_code
    ON CONFLICT ("SecurityProfile_Id", "InstitutionalResponsibility_Id") DO NOTHING;
    UPDATE user_security_profile_assignments assignment
    SET "SecurityProfile_Id" = target_id
    FROM security_profiles old_profile
    WHERE assignment."SecurityProfile_Id" = old_profile."Id"
      AND old_profile.code LIKE 'TEST_%' || item.responsibility_code;
  END LOOP;
  DELETE FROM profile_responsibilities WHERE "SecurityProfile_Id" IN (SELECT "Id" FROM security_profiles WHERE code LIKE 'TEST_%');
  DELETE FROM security_profiles WHERE code LIKE 'TEST_%';
END $$;
