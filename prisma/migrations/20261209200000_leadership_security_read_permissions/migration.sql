-- Leadership profiles can consult the security catalog applicable to their IES.
INSERT INTO responsibility_permissions ("InstitutionalResponsibility_Id", "Permission_Id")
SELECT responsibility."Id", permission."Id"
FROM institutional_responsibilities responsibility
JOIN permissions permission ON permission.code IN (
  'security.users.read',
  'security.profiles.read',
  'security.responsibilities.read',
  'security.audit.read'
)
WHERE responsibility.code IN ('VICERRECTOR_ACADEMICO', 'RECTOR')
ON CONFLICT ("InstitutionalResponsibility_Id", "Permission_Id") DO NOTHING;
