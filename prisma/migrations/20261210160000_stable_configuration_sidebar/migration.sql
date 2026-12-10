-- Keep the Facultades entry visible in the shared configuration sidebar.
-- Editing remains protected by the page/action authorization checks.
UPDATE "navigation_items" item
SET "required_permission" = NULL
FROM "navigation_menus" menu
WHERE item."NavigationMenu_Id" = menu."Id"
  AND menu."key" = 'global-sidebar'
  AND item."key" = 'settings-faculties';
