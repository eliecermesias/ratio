UPDATE "navigation_items" faculty
SET "enabled" = false
FROM "navigation_menus" menu
WHERE faculty."NavigationMenu_Id" = menu."Id"
  AND menu."key" = 'global-sidebar'
  AND faculty."key" = 'security-faculties';

INSERT INTO "navigation_items" (
  "NavigationMenu_Id", "Parent_NavigationItem_Id", "key", "label", "href", "icon_key", "required_permission", "sort_order", "enabled", "created_at", "updated_at"
)
SELECT menu."Id", parent."Id", 'settings-faculties', 'Facultades', '/configuracion/facultades', 'building', 'security.responsibilities.read', 1, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "navigation_menus" menu
JOIN "navigation_items" parent ON parent."NavigationMenu_Id" = menu."Id" AND parent."key" = 'settings'
WHERE menu."key" = 'global-sidebar'
  AND NOT EXISTS (SELECT 1 FROM "navigation_items" existing WHERE existing."NavigationMenu_Id" = menu."Id" AND existing."key" = 'settings-faculties');

UPDATE "navigation_items" item
SET "sort_order" = CASE item."key"
  WHEN 'settings-institutions' THEN 0
  WHEN 'settings-faculties' THEN 1
  WHEN 'settings-programs' THEN 2
  WHEN 'settings-periods' THEN 3
  WHEN 'settings-catalog' THEN 4
  WHEN 'settings-profile' THEN 5
  WHEN 'settings-preferences' THEN 6
  WHEN 'settings-notifications' THEN 7
  WHEN 'settings-accessibility' THEN 8
  WHEN 'settings-security' THEN 9
  WHEN 'settings-ai' THEN 10
  WHEN 'settings-moodle' THEN 11
  ELSE item."sort_order"
END
FROM "navigation_menus" menu
WHERE item."NavigationMenu_Id" = menu."Id" AND menu."key" = 'global-sidebar' AND item."key" LIKE 'settings-%';

UPDATE "navigation_items" item
SET "sort_order" = CASE item."key"
  WHEN 'security-users' THEN 0
  WHEN 'security-profiles' THEN 1
  WHEN 'security-responsibilities' THEN 2
  WHEN 'security-permissions' THEN 3
  WHEN 'security-assignments' THEN 4
  WHEN 'security-audit' THEN 5
  ELSE item."sort_order"
END
FROM "navigation_menus" menu
WHERE item."NavigationMenu_Id" = menu."Id" AND menu."key" = 'global-sidebar' AND item."key" LIKE 'security-%';
