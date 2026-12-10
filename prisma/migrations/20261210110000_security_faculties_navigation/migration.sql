INSERT INTO "navigation_items" (
  "NavigationMenu_Id", "Parent_NavigationItem_Id", "key", "label", "href", "icon_key", "required_permission", "sort_order", "enabled", "created_at", "updated_at"
)
SELECT menu."Id", parent."Id", 'security-faculties', 'Facultades', '/seguridad/facultades', 'building', 'security.responsibilities.read', 6, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "navigation_menus" menu
JOIN "navigation_items" parent ON parent."NavigationMenu_Id" = menu."Id" AND parent."key" = 'security'
WHERE menu."key" = 'global-sidebar'
  AND NOT EXISTS (
    SELECT 1 FROM "navigation_items" existing
    WHERE existing."NavigationMenu_Id" = menu."Id" AND existing."key" = 'security-faculties'
  );
