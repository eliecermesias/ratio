import assert from "node:assert/strict";
import test from "node:test";
import { evaluatePlaneaIAResourceAvailability } from "../../src/lib/planeaia/resource-policy.ts";

test("distingue cantidad insuficiente, mantenimiento y disponibilidad", () => {
  assert.deepEqual(evaluatePlaneaIAResourceAvailability({ quantityAvailable: 10, availabilityStatus: "AVAILABLE", reservedQuantity: 3, requestedQuantity: 4 }), { available: true, maintenance: false, insufficientQuantity: false, remainingQuantity: 7 });
  assert.equal(evaluatePlaneaIAResourceAvailability({ quantityAvailable: 5, availabilityStatus: "PARTIAL", reservedQuantity: 3, requestedQuantity: 4 }).insufficientQuantity, true);
  assert.equal(evaluatePlaneaIAResourceAvailability({ quantityAvailable: 20, availabilityStatus: "AVAILABLE", maintenanceStartsAt: new Date("2027-02-10"), maintenanceEndsAt: new Date("2027-02-12"), reservedQuantity: 0, requestedQuantity: 1, neededFrom: new Date("2027-02-11"), neededUntil: new Date("2027-02-11T12:00:00Z") }).maintenance, true);
});
