import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("el contrato de responsabilidades conserva relaciones, unicidad y estado", async () => {
  const schema = await readFile(new URL("../../prisma/schema.prisma", import.meta.url), "utf8");
  const migration = await readFile(new URL("../../prisma/migrations/20261209170000_security_responsibility_management/migration.sql", import.meta.url), "utf8");
  assert.match(schema, /model InstitutionalResponsibility \{[\s\S]*?code\s+String\s+@unique[\s\S]*?isActive\s+Boolean/);
  assert.match(schema, /model ResponsibilityPermission \{[\s\S]*?@@unique\(\[responsibilityId, permissionId\]\)/);
  assert.match(schema, /model ProfileResponsibility \{[\s\S]*?@@unique\(\[profileId, responsibilityId\]\)/);
  assert.match(migration, /ALTER TABLE "institutional_responsibilities"[\s\S]*?ADD COLUMN "is_active"/);
  assert.match(migration, /INSERT INTO "responsibility_permissions"/);
  assert.match(migration, /ON CONFLICT \("InstitutionalResponsibility_Id", "Permission_Id"\) DO NOTHING/);
});

test("el contrato de auditoría cubre mutaciones de responsabilidades y perfiles", async () => {
  const source = await readFile(new URL("../../src/lib/security-governance.ts", import.meta.url), "utf8");
  for (const action of [
    "SECURITY_RESPONSIBILITY_CREATED",
    "SECURITY_RESPONSIBILITY_UPDATED",
    "SECURITY_RESPONSIBILITY_PERMISSIONS_SYNCED",
    "SECURITY_PROFILE_RESPONSIBILITIES_SYNCED",
  ]) assert.match(source, new RegExp(action));
  assert.match(source, /security\.responsibilities\.manage/);
  assert.match(source, /isolationLevel: "Serializable"/);
});
