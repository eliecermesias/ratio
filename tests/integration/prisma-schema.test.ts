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
    "InstitutionalResponsibility",
    "ResponsibilityAssignment",
    "TeachingAssignment",
  ]) {
    assert.match(schema, new RegExp(`model ${model} \\{`));
  }

  assert.match(schema, /@@unique\(\[userId, institutionId\]\)/);
  assert.match(schema, /@@unique\(\[provider, providerAccountId\]\)/);
  assert.match(schema, /email\s+String\?\s+@unique/);
  assert.match(schema, /@@unique\(\[institutionId, sniesCode\]\)/);
  assert.match(schema, /isArchived\s+Boolean\s+@default\(false\) @map\("is_archived"\)/);
  assert.match(schema, /disabledByInstitution\s+Boolean\s+@default\(false\) @map\("disabled_by_institution"\)/);
  assert.match(schema, /enum ResponsibilityCode/);
  assert.match(schema, /enum ResponsibilityScopeType/);
  assert.match(schema, /enum TeachingAssignmentStatus/);
  assert.match(schema, /@@index\(\[userId, institutionId, status, startsAt, endsAt\]\)/);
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

test("el esquema incluye preferencias y conexiones personales de IA", async () => {
  const schema = await readFile(schemaUrl, "utf8");

  for (const model of [
    "UserPreference",
    "AiProviderDefinition",
    "SecretEnvelope",
    "UserAiConnection",
  ]) {
    assert.match(schema, new RegExp(`model ${model} \\{`));
  }

  assert.match(schema, /locale\s+String\s+@default\("es-CO"\)/);
  assert.match(schema, /@@unique\(\[userId, providerDefinitionId\]\)/);
  assert.match(schema, /defaultAiConnectionId\s+Int\?\s+@unique/);
  assert.match(schema, /fallbackAiConnectionId\s+Int\?\s+@unique/);
});

test("la identidad institucional define modalidades, procedencia y unicidad", async () => {
  const schema = await readFile(schemaUrl, "utf8");
  const migration = await readFile(
    new URL("../../prisma/migrations/20261202150000_identity_account_constraints/migration.sql", import.meta.url),
    "utf8",
  );

  assert.match(schema, /enum AccountMode[\s\S]*?\{[\s\S]*?INDIVIDUAL\s+CORPORATE/);
  assert.match(schema, /accountMode\s+AccountMode\s+@default\(INDIVIDUAL\)/);
  assert.match(schema, /corporateInstitutionId\s+Int\?/);
  assert.match(schema, /enum MembershipOrigin\s*\{[^}]*FEDERATED_INSTITUTION/);
  assert.match(schema, /@@unique\(\[userId, institutionId\]\)/);
  assert.match(migration, /users_account_mode_institution_check/);
  assert.match(migration, /account_mode[\s\S]*INDIVIDUAL[\s\S]*corporate_institution_id[\s\S]*IS NULL/);
  assert.match(migration, /account_mode[\s\S]*CORPORATE[\s\S]*corporate_institution_id[\s\S]*IS NOT NULL/);
});

test("la evidencia y las vinculaciones de dominio conservan fuente y estado", async () => {
  const schema = await readFile(schemaUrl, "utf8");

  assert.match(schema, /model InstitutionDomainEvidence\s*\{/);
  assert.match(schema, /sourceId\s+String/);
  assert.match(schema, /originalValue\s+String/);
  assert.match(schema, /fingerprint\s+String/);
  assert.match(schema, /model InstitutionDomainCandidate\s*\{/);
  assert.match(schema, /model InstitutionDomainBinding\s*\{/);
  assert.match(schema, /domain\s+String\s+@unique/);
  assert.match(schema, /InstitutionDomainBindingStatus/);
});

test("el modelo Moodle separa instancia, conexión cifrada, curso remoto y vínculo institucional", async () => {
  const schema = await readFile(schemaUrl, "utf8");
  const migration = await readFile(new URL("../../prisma/migrations/20261202130000_identity_and_moodle/migration.sql", import.meta.url), "utf8");
  assert.match(schema, /model MoodleInstance\s*\{[\s\S]*?@@unique\(\[institutionId, canonicalUrl\]\)/);
  assert.match(schema, /model MoodleUserConnection\s*\{[\s\S]*?secretId\s+Int\?[\s\S]*?@@unique\(\[userId, instanceId\]\)/);
  assert.match(schema, /model MoodleCourse\s*\{[\s\S]*?@@unique\(\[connectionId, remoteId\]\)/);
  assert.match(schema, /model MoodleCourseProgramLink\s*\{/);
  assert.match(schema, /model SecretEnvelope\s*\{[\s\S]*?moodleConnection MoodleUserConnection\?/);
  assert.match(migration, /CREATE TABLE "moodle_user_connections"/);
  assert.match(migration, /secret_id/);
});
