import assert from "node:assert/strict";
import test from "node:test";
import { programsToRestoreAfterInstitutionReactivation } from "../../src/lib/catalog/affiliation-reactivation.ts";

test("reactivar una IES restaura todos los programas asociados al entrar en la cascada", () => {
  const result = programsToRestoreAfterInstitutionReactivation([
    { programId: 1, isActive: false, disabledByInstitution: true },
    { programId: 2, isActive: false, disabledByInstitution: true },
    { programId: 3, isActive: false, disabledByInstitution: false },
  ]);
  assert.deepEqual(result, [1, 2]);
});
