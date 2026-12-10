-- Keep each global profile aligned with its own responsibility. The legacy
-- Rector profile had accumulated Director/Vicerrector links and made the
-- one-non-teaching-profile rule reject valid director assignments.
DELETE FROM profile_responsibilities link
USING security_profiles profile, institutional_responsibilities responsibility
WHERE link."SecurityProfile_Id" = profile."Id"
  AND link."InstitutionalResponsibility_Id" = responsibility."Id"
  AND profile.code = 'RECTOR'
  AND responsibility.code IN ('DIRECTOR_PROGRAMA', 'VICERRECTOR_ACADEMICO');
