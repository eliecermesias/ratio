import assert from "node:assert/strict";
import test from "node:test";
import {
  SettingsValidationError,
  updateOwnAccessibility,
  updateOwnNotifications,
  updateOwnPreferences,
  updateOwnProfile,
} from "../../src/lib/settings/service.ts";

function database() {
  const writes: unknown[] = [];
  return {
    writes,
    user: { async updateMany(args: unknown) { writes.push(args); return { count: 1 }; } },
    userInstitution: {
      async findFirst(args: { where: { userId: number; institutionId: number } }) {
        return args.where.userId === 1 && args.where.institutionId === 2
          ? { institutionId: 2 }
          : null;
      },
    },
    userPreference: { async upsert(args: unknown) { writes.push(args); return {}; } },
    auditEvent: { async create(args: unknown) { writes.push(args); return {}; } },
  };
}

test("actualiza únicamente el perfil del actor validado", async () => {
  const db = database();
  await updateOwnProfile(db, 1, { name: "Docente Ejemplo" });
  assert.match(JSON.stringify(db.writes[0]), /"id":1/);

  const untouched = database();
  await assert.rejects(
    updateOwnProfile(untouched, 1, { name: "x" }),
    SettingsValidationError,
  );
  assert.equal(untouched.writes.length, 0);
});

test("valida locale e institución antes de persistir", async () => {
  const db = database();
  await updateOwnPreferences(db, 1, {
    locale: "en",
    timezone: "America/Bogota",
    preferredInstitutionId: 2,
  });
  assert.match(JSON.stringify(db.writes[0]), /"locale":"en"/);

  const untouched = database();
  await assert.rejects(
    updateOwnPreferences(untouched, 1, {
      locale: "fr",
      timezone: "America/Bogota",
    }),
    SettingsValidationError,
  );
  assert.equal(untouched.writes.length, 0);
});

test("mantiene obligatorias las notificaciones de seguridad y cumplimiento", async () => {
  const db = database();
  await updateOwnNotifications(db, 1, {
    academic: false,
    email: false,
    digest: false,
  });
  const write = JSON.stringify(db.writes[0]);
  assert.match(write, /"security":true/);
  assert.match(write, /"compliance":true/);
});

test("rechaza densidad inválida sin alterar accesibilidad", async () => {
  const db = database();
  await assert.rejects(
    updateOwnAccessibility(db, 1, {
      highContrast: true,
      reducedMotion: true,
      density: "TINY",
    }),
    SettingsValidationError,
  );
  assert.equal(db.writes.length, 0);
});
