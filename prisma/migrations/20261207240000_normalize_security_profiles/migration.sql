WITH definitions(institution_id, code, name, responsibility_code) AS (
  VALUES
    (685, 'TEST_USBCALI_RECTOR', 'Rector USB Cali', 'RECTOR'),
    (685, 'TEST_USBCALI_VICERRECTOR', 'Vicerrector USB Cali', 'VICERRECTOR_ACADEMICO'),
    (685, 'TEST_USBCALI_DECANO', 'Decano USB Cali', 'DECANO'),
    (685, 'TEST_USBCALI_DIRECTOR', 'Director USB Cali', 'DIRECTOR_PROGRAMA'),
    (685, 'TEST_USBCALI_DOCENTE', 'Docente USB Cali', 'DOCENTE'),
    (421, 'TEST_USC_RECTOR', 'Rector USC', 'RECTOR'),
    (421, 'TEST_USC_VICERRECTOR', 'Vicerrector USC', 'VICERRECTOR_ACADEMICO'),
    (421, 'TEST_USC_DECANO', 'Decano USC', 'DECANO'),
    (421, 'TEST_USC_DIRECTOR', 'Director USC', 'DIRECTOR_PROGRAMA'),
    (421, 'TEST_USC_DOCENTE', 'Docente USC', 'DOCENTE')
)
INSERT INTO security_profiles (code, name, description, type, "Institution_Id", status, "CreatedBy_User_Id", created_at, updated_at)
SELECT d.code, d.name, 'Perfil reutilizable de pruebas por cargo.', 'INSTITUTIONAL', d.institution_id, 'ACTIVE',
       (SELECT MIN(u."Id") FROM users u JOIN user_global_roles ugr ON ugr."User_Id" = u."Id" JOIN global_roles gr ON gr."Id" = ugr."GlobalRole_Id" WHERE gr.code = 'SUPERADMIN'), now(), now()
FROM definitions d
JOIN institutions i ON i."Id" = d.institution_id
ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, type = EXCLUDED.type, "Institution_Id" = EXCLUDED."Institution_Id", status = 'ACTIVE', updated_at = now();

WITH definitions(institution_id, code, responsibility_code) AS (
  VALUES
    (685, 'TEST_USBCALI_RECTOR', 'RECTOR'), (685, 'TEST_USBCALI_VICERRECTOR', 'VICERRECTOR_ACADEMICO'),
    (685, 'TEST_USBCALI_DECANO', 'DECANO'), (685, 'TEST_USBCALI_DIRECTOR', 'DIRECTOR_PROGRAMA'), (685, 'TEST_USBCALI_DOCENTE', 'DOCENTE'),
    (421, 'TEST_USC_RECTOR', 'RECTOR'), (421, 'TEST_USC_VICERRECTOR', 'VICERRECTOR_ACADEMICO'),
    (421, 'TEST_USC_DECANO', 'DECANO'), (421, 'TEST_USC_DIRECTOR', 'DIRECTOR_PROGRAMA'), (421, 'TEST_USC_DOCENTE', 'DOCENTE')
)
INSERT INTO profile_responsibilities ("SecurityProfile_Id", "InstitutionalResponsibility_Id")
SELECT profile."Id", responsibility."Id"
FROM definitions d
JOIN security_profiles profile ON profile.code = d.code
JOIN institutional_responsibilities responsibility ON responsibility.code = d.responsibility_code::"ResponsibilityCode"
ON CONFLICT ("SecurityProfile_Id", "InstitutionalResponsibility_Id") DO NOTHING;

WITH mapping AS (
  SELECT assignment."Id" AS assignment_id, target."Id" AS target_id
  FROM user_security_profile_assignments assignment
  JOIN security_profiles old_profile ON old_profile."Id" = assignment."SecurityProfile_Id"
  JOIN profile_responsibilities old_link ON old_link."SecurityProfile_Id" = old_profile."Id"
  JOIN institutional_responsibilities old_responsibility ON old_responsibility."Id" = old_link."InstitutionalResponsibility_Id"
  JOIN security_profiles target ON target.code = CASE
    WHEN assignment."Institution_Id" = 685 AND old_responsibility.code = 'VICERRECTOR_ACADEMICO' THEN 'TEST_USBCALI_VICERRECTOR'
    WHEN assignment."Institution_Id" = 685 AND old_responsibility.code = 'DECANO' THEN 'TEST_USBCALI_DECANO'
    WHEN assignment."Institution_Id" = 685 AND old_responsibility.code = 'DIRECTOR_PROGRAMA' THEN 'TEST_USBCALI_DIRECTOR'
    WHEN assignment."Institution_Id" = 685 AND old_responsibility.code = 'DOCENTE' THEN 'TEST_USBCALI_DOCENTE'
    WHEN assignment."Institution_Id" = 421 AND old_responsibility.code = 'VICERRECTOR_ACADEMICO' THEN 'TEST_USC_VICERRECTOR'
    WHEN assignment."Institution_Id" = 421 AND old_responsibility.code = 'DECANO' THEN 'TEST_USC_DECANO'
    WHEN assignment."Institution_Id" = 421 AND old_responsibility.code = 'DIRECTOR_PROGRAMA' THEN 'TEST_USC_DIRECTOR'
    WHEN assignment."Institution_Id" = 421 AND old_responsibility.code = 'DOCENTE' THEN 'TEST_USC_DOCENTE'
  END
  WHERE old_profile.code IN ('TEST_USBCALI_VICERRECTOR', 'TEST_USBCALI_DECANO', 'TEST_USBCALI_DIRECTOR', 'TEST_USBCALI_DOCENTE_1', 'TEST_USBCALI_DOCENTE_2', 'TEST_USC_VICERRECTOR', 'TEST_USC_DECANO', 'TEST_USC_DIRECTOR', 'TEST_USC_DOCENTE_1', 'TEST_USC_DOCENTE_2')
)
UPDATE user_security_profile_assignments assignment
SET "SecurityProfile_Id" = mapping.target_id
FROM mapping
WHERE assignment."Id" = mapping.assignment_id;

UPDATE security_profiles
SET status = 'INACTIVE'
WHERE code IN ('TEST_USBCALI_DOCENTE_1', 'TEST_USBCALI_DOCENTE_2', 'TEST_USC_DOCENTE_1', 'TEST_USC_DOCENTE_2');
