import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const schemaUrl = new URL("../../prisma/schema.prisma", import.meta.url);

test("el esquema declara el agregado institucional y sus relaciones", async () => {
  const schema = await readFile(schemaUrl, "utf8");

  for (const model of [
    "Institution",
    "AcademicProgramCatalogEntry",
    "ProgramOfferingLocation",
    "InstitutionalAccreditation",
    "UserInstitution",
    "UserProgram",
    "UserActiveContext",
  ]) {
    assert.match(schema, new RegExp(`model ${model} \\{`));
  }

  assert.match(schema, /@@unique\(\[userId, institutionId\]\)/);
  assert.match(schema, /@@unique\(\[institutionId, sniesCode\]\)/);
  assert.match(schema, /isArchived\s+Boolean\s+@default\(false\) @map\("is_archived"\)/);
  assert.match(schema, /disabledByInstitution\s+Boolean\s+@default\(false\) @map\("disabled_by_institution"\)/);
});

test("el esquema incluye sincronización, permisos, solicitudes y auditoría", async () => {
  const schema = await readFile(schemaUrl, "utf8");

  for (const model of [
    "CatalogSyncRun",
    "CatalogSyncIssue",
    "CatalogSyncSchedule",
    "Permission",
    "GlobalRole",
    "CatalogMissingProgramRequest",
    "OutboxEvent",
    "AuditEvent",
  ]) {
    assert.match(schema, new RegExp(`model ${model} \\{`));
  }

  assert.match(schema, /@@unique\(\[source, periodKey\]\)/);
  assert.match(schema, /enum MissingProgramRequestStatus/);
});
