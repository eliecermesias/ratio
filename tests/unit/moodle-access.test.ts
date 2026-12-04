import test from "node:test";
import assert from "node:assert/strict";
import { canAccessMoodleInstitution, canManageMoodleInstitution } from "../../src/lib/moodle/access.ts";

test("cuenta corporativa Moodle se restringe a su IES activa única", () => {
  const corporate = { accountMode: "CORPORATE", corporateInstitutionId: 12, corporateInstitution: { isEnabled: true, officialStatus: "ACTIVE" }, institutionMemberships: [] };
  assert.equal(canAccessMoodleInstitution(corporate, 12), true);
  assert.equal(canAccessMoodleInstitution(corporate, 13), false);
  assert.equal(canAccessMoodleInstitution({ ...corporate, corporateInstitution: { isEnabled: false, officialStatus: "ACTIVE" } }, 12), false);
});

test("cuenta individual Moodle solo usa IES con pertenencia consultada y activa", () => {
  const individual = { accountMode: "INDIVIDUAL", corporateInstitutionId: null, institutionMemberships: [{ institutionId: 5 }] };
  assert.equal(canAccessMoodleInstitution(individual, 5), true);
  assert.equal(canAccessMoodleInstitution(individual, 6), false);
});


test("la administración Moodle requiere permiso de IES o rol global SUPERADMIN", () => {
  assert.equal(canManageMoodleInstitution(false, { canManageMoodle: true }), true);
  assert.equal(canManageMoodleInstitution(false, { canManageMoodle: false }), false);
  assert.equal(canManageMoodleInstitution(true, null), true);
});
