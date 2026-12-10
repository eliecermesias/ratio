-- Correct the legacy test-profile merge where VICERRECTOR matched RECTOR.
UPDATE user_security_profile_assignments assignment
SET "SecurityProfile_Id" = target."Id"
FROM users user_row
JOIN security_profiles target ON target.code = 'VICERRECTOR_ACADEMICO'
WHERE assignment."User_Id" = user_row."Id"
  AND assignment.status = 'ACTIVE'
  AND user_row.email ILIKE 'test.vicerrector.%'
  AND assignment."Institution_Id" IN (421, 685);
