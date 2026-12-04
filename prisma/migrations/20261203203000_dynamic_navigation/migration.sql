CREATE TYPE "NavigationMenuScope" AS ENUM ('GLOBAL_SIDEBAR', 'MODULE_TOPBAR');

CREATE TABLE "navigation_menus" (
  "Id" SERIAL PRIMARY KEY,
  "key" TEXT NOT NULL UNIQUE,
  "scope" "NavigationMenuScope" NOT NULL,
  "module_slug" TEXT,
  "enabled" BOOLEAN NOT NULL DEFAULT TRUE,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL
);

CREATE TABLE "navigation_items" (
  "Id" SERIAL PRIMARY KEY,
  "NavigationMenu_Id" INTEGER NOT NULL REFERENCES "navigation_menus"("Id") ON DELETE CASCADE,
  "Parent_NavigationItem_Id" INTEGER REFERENCES "navigation_items"("Id") ON DELETE CASCADE,
  "key" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "description" TEXT,
  "href" TEXT,
  "icon_key" TEXT,
  "module_slug" TEXT,
  "required_permission" TEXT,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "enabled" BOOLEAN NOT NULL DEFAULT TRUE,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL
);

CREATE UNIQUE INDEX "navigation_menus_scope_module_slug_key" ON "navigation_menus"("scope", "module_slug");
CREATE INDEX "navigation_menus_scope_enabled_idx" ON "navigation_menus"("scope", "enabled");
CREATE UNIQUE INDEX "navigation_items_menu_key_key" ON "navigation_items"("NavigationMenu_Id", "key");
CREATE INDEX "navigation_items_tree_order_idx" ON "navigation_items"("NavigationMenu_Id", "Parent_NavigationItem_Id", "sort_order");
CREATE INDEX "navigation_items_permission_idx" ON "navigation_items"("required_permission");
