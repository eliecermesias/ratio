import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../../", import.meta.url);
async function source(path: string) { return readFile(new URL(path, root), "utf8"); }

test("la administración Moodle delega permisos por institución y protege la asignación", async () => {
  const [schema, actions, settings] = await Promise.all([
    source("prisma/schema.prisma"), source("src/app/configuracion/moodle-actions.ts"), source("src/app/configuracion/moodle-settings.tsx"),
  ]);
  assert.match(schema, /canManageMoodle\s+Boolean\s+@default\(false\)/);
  assert.match(actions, /canManageMoodleInstitution\(globalAdmin, institutionManager\)/);
  assert.match(actions, /updateMoodleManagerAccess[\s\S]*requireSuperadmin\(\)/);
  assert.match(settings, /MoodleManagerAssignmentForm/);
  assert.match(settings, /MoodleInstanceForm/);
});

test("la experiencia personal ofrece solo conexión, lectura, sincronización y vínculo", async () => {
  const [settings, adapter, actions] = await Promise.all([
    source("src/app/configuracion/moodle-settings.tsx"), source("src/lib/moodle/adapter.ts"), source("src/app/configuracion/moodle-actions.ts"),
  ]);
  assert.match(settings, /MoodleConnectForm/);
  assert.match(settings, /MoodleSyncForm/);
  assert.match(settings, /MoodleCourseLinkForm/);
  assert.match(adapter, /core_enrol_get_users_courses/);
  assert.doesNotMatch(adapter, /core_course_create_courses|core_course_update_courses|core_course_delete_courses/);
  assert.doesNotMatch(actions, /grade|enrol_users|create_course/);
});
