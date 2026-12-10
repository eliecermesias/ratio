UPDATE "navigation_items" item
SET "required_permission" = 'security.responsibilities.read'
FROM "navigation_menus" menu
WHERE item."NavigationMenu_Id" = menu."Id"
  AND menu."key" = 'global-sidebar'
  AND item."key" = 'settings-faculties';
