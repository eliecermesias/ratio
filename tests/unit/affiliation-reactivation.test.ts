import assert from "node:assert/strict";
import test from "node:test";
import { programsToRestoreAfterInstitutionReactivation } from "../../src/lib/catalog/affiliation-reactivation.ts";

test("reactivar una IES restaura todos los programas asociados al entrar en la cascada", () => {
  const result = programsToRestoreAfterInstitutionReactivation([
    { programId: "cascade", isActive: false, disabledByInstitution: true },
    { programId: "previously-inactive-but-associated", isActive: false, disabledByInstitution: true },
    { programId: "unrelated", isActive: false, disabledByInstitution: false },
  ]);
  assert.deepEqual(result, ["cascade", "previously-inactive-but-associated"]);
});
