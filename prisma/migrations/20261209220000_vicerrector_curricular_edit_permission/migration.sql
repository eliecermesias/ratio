-- Vicerrector has the complete curricular editing capability within the active IES.
INSERT INTO responsibility_permissions ("InstitutionalResponsibility_Id", "Permission_Id")
SELECT responsibility."Id", permission."Id"
FROM institutional_responsibilities responsibility
JOIN permissions permission ON permission.code = 'curricular.edit'
WHERE responsibility.code = 'VICERRECTOR_ACADEMICO'
ON CONFLICT ("InstitutionalResponsibility_Id", "Permission_Id") DO NOTHING;
