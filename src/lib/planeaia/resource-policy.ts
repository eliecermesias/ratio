export type ResourceAvailabilityInput = { quantityAvailable: number | null; availabilityStatus: "AVAILABLE" | "PARTIAL" | "UNAVAILABLE" | "MAINTENANCE"; maintenanceStartsAt?: Date | null; maintenanceEndsAt?: Date | null; reservedQuantity: number; requestedQuantity: number; neededFrom?: Date | null; neededUntil?: Date | null };

function overlaps(leftStart?: Date | null, leftEnd?: Date | null, rightStart?: Date | null, rightEnd?: Date | null) {
  if (!leftStart || !leftEnd || !rightStart || !rightEnd) return false;
  return leftStart < rightEnd && leftEnd > rightStart;
}

export function evaluatePlaneaIAResourceAvailability(input: ResourceAvailabilityInput) {
  const maintenance = input.availabilityStatus === "MAINTENANCE" || overlaps(input.maintenanceStartsAt, input.maintenanceEndsAt, input.neededFrom, input.neededUntil);
  const available = input.availabilityStatus !== "UNAVAILABLE" && !maintenance && (input.quantityAvailable === null || input.quantityAvailable - input.reservedQuantity >= input.requestedQuantity);
  return { available, maintenance, insufficientQuantity: !maintenance && input.quantityAvailable !== null && input.quantityAvailable - input.reservedQuantity < input.requestedQuantity, remainingQuantity: input.quantityAvailable === null ? null : Math.max(input.quantityAvailable - input.reservedQuantity, 0) };
}
