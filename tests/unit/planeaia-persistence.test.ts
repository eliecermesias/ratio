import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const migration = readFileSync(new URL("../../prisma/migrations/20261217100000_planeaia_session_plans/migration.sql", import.meta.url), "utf8");
const resourcesMigration = readFileSync(new URL("../../prisma/migrations/20261217110000_planeaia_materials_resources_documents/migration.sql", import.meta.url), "utf8");
const schedulingMigration = readFileSync(new URL("../../prisma/migrations/20261217120000_planeaia_academic_scheduling/migration.sql", import.meta.url), "utf8");
const schema = readFileSync(new URL("../../prisma/schema.prisma", import.meta.url), "utf8");

test("la migración de planes conserva el alcance institucional, académico y temporal", () => {
  assert.match(migration, /CREATE TABLE "planeaia_session_plans"/);
  assert.match(migration, /CREATE TABLE "planeaia_session_plan_agenda_selections"/);
  for (const indexName of [
    "planeaia_session_plans_Institution_Id_session_key_version_key",
    "planeaia_session_plans_Institution_Id_AcademicCourseCatalog_Id_group_code_AcademicPeriod_Id_idx",
    "planeaia_session_plans_Institution_Id_AcademicProgramCatalogEntry_Id_AcademicPeriod_Id_status_idx",
    "planeaia_session_plan_agenda_selections_Institution_Id_agenda_item_id_idx",
  ]) assert.match(migration, new RegExp(indexName));
  assert.match(migration, /"agenda_item_snapshot" JSONB NOT NULL/);
  assert.match(migration, /REFERENCES "institutions"\("Id"\) ON DELETE RESTRICT/);
});

test("el esquema público expone versionamiento y selección de temas", () => {
  assert.match(schema, /model PlaneaIASessionPlan \{/);
  assert.match(schema, /status\s+PlaneaIASessionPlanStatus/);
  assert.match(schema, /@@unique\(\[institutionId, sessionKey, version\]\)/);
  assert.match(schema, /model PlaneaIASessionPlanAgendaSelection \{/);
  assert.match(schema, /agendaItemSnapshot\s+Json/);
});

test("materiales y recursos conservan procedencia, aislamiento y estados de solicitud", () => {
  for (const table of ["planeaia_material_suggestions", "planeaia_resource_items", "planeaia_resource_requests", "planeaia_resource_request_items", "planeaia_resource_request_reviews"]) assert.match(resourcesMigration, new RegExp(`CREATE TABLE "${table}"`));
  for (const indexName of [
    "planeaia_material_suggestions_Institution_Id_verification_status_created_at_idx",
    "planeaia_resource_items_Institution_Id_category_status_idx",
    "planeaia_resource_requests_Institution_Id_program_period_status_idx",
    "planeaia_resource_request_items_institution_request_idx",
    "planeaia_resource_request_reviews_Institution_Id_request_created_at_idx",
  ]) assert.match(resourcesMigration, new RegExp(indexName));
  assert.match(resourcesMigration, /"provenance" TEXT NOT NULL/);
  assert.match(resourcesMigration, /"verification_status" "PlaneaIAMaterialVerificationStatus"/);
  assert.match(resourcesMigration, /'APPROVED_WITH_CHANGES'/);
  assert.match(schema, /model PlaneaIAMaterialSuggestion \{/);
  assert.match(schema, /model PlaneaIAResourceRequestReview \{/);
});

test("destinatarios y documentos guardan fotografías versionadas independientes", () => {
  assert.match(resourcesMigration, /CREATE TABLE "planeaia_request_recipients"/);
  assert.match(resourcesMigration, /CREATE TABLE "planeaia_generated_documents"/);
  assert.match(resourcesMigration, /"recipient_snapshot" JSONB NOT NULL/);
  assert.match(resourcesMigration, /"content" JSONB NOT NULL/);
  assert.match(resourcesMigration, /"planeaia_generated_documents_Institution_Id_request_type_version_key"/);
  assert.match(schema, /model PlaneaIARequestRecipient \{/);
  assert.match(schema, /model PlaneaIAGeneratedDocument \{/);
});

test("la programación conserva recurrencia, excepciones y ocurrencias por IES y período", () => {
  for (const table of ["planeaia_teacher_availability_rules", "planeaia_teacher_availability_exceptions", "planeaia_schedules", "planeaia_schedule_occurrences"]) assert.match(schedulingMigration, new RegExp(`CREATE TABLE "${table}"`));
  for (const indexName of [
    "planeaia_teacher_availability_rules_Institution_Period_Teacher_Day_idx",
    "planeaia_teacher_availability_exceptions_Institution_Period_Teacher_Date_idx",
    "planeaia_schedules_Institution_Period_Teacher_Range_idx",
    "planeaia_schedules_Institution_Day_Time_Status_idx",
    "planeaia_schedule_occurrences_Institution_Date_Range_Status_idx",
  ]) assert.match(schedulingMigration, new RegExp(indexName));
  assert.match(schedulingMigration, /'HOLIDAY', 'ABSENCE', 'BLOCK'/);
  assert.match(schedulingMigration, /'DRAFT', 'PUBLISHED', 'CANCELLED'/);
  assert.match(schema, /model PlaneaIATeacherAvailabilityRule \{/);
  assert.match(schema, /model PlaneaIAAvailabilityException \{/);
  assert.match(schema, /model PlaneaIAScheduleOccurrence \{/);
});
