-- El perfil docente puede consultar el catálogo curricular activo de su IES.
-- La edición continúa reservada a responsabilidades con curricular.edit.
INSERT INTO "responsibility_permissions" ("InstitutionalResponsibility_Id", "Permission_Id")
SELECT r."Id", p."Id"
FROM "institutional_responsibilities" r
JOIN "permissions" p ON p."code" = 'curricular.read'
WHERE r."code" = 'DOCENTE'
ON CONFLICT ("InstitutionalResponsibility_Id", "Permission_Id") DO NOTHING;

-- Down migration manual:
-- DELETE FROM "responsibility_permissions"
-- WHERE "InstitutionalResponsibility_Id" = (SELECT "Id" FROM "institutional_responsibilities" WHERE "code" = 'DOCENTE')
--   AND "Permission_Id" = (SELECT "Id" FROM "permissions" WHERE "code" = 'curricular.read');
