import { prisma } from "../prisma.ts";
import { evaluatePlaneaIAResourceAvailability } from "./resource-policy.ts";
import { assertPlaneaIAAuditChangesSafe } from "./audit-policy.ts";

export async function listPlaneaIAResourceAvailability(input: { actorId?: number; institutionId: number; resourceIds?: number[]; neededFrom?: Date | null; neededUntil?: Date | null; requestedQuantities?: Record<string, number> }) {
  const resources = await prisma.planeaIAResourceItem.findMany({ where: { institutionId: input.institutionId, ...(input.resourceIds?.length ? { id: { in: input.resourceIds } } : {}) }, orderBy: [{ category: "asc" }, { name: "asc" }] });
  const reserved = await prisma.planeaIAResourceRequestItem.findMany({ where: { institutionId: input.institutionId, resourceId: input.resourceIds?.length ? { in: input.resourceIds } : { not: null }, request: { status: { in: ["SUBMITTED", "IN_REVIEW", "APPROVED", "APPROVED_WITH_CHANGES"] } }, ...(input.neededFrom && input.neededUntil ? { OR: [{ neededFrom: null }, { neededUntil: null }, { neededFrom: { lt: input.neededUntil }, neededUntil: { gt: input.neededFrom } }] } : {}) }, select: { resourceId: true, quantity: true } });
  const reservedByResource = new Map<number, number>();
  for (const item of reserved) if (item.resourceId) reservedByResource.set(item.resourceId, (reservedByResource.get(item.resourceId) ?? 0) + item.quantity);
  const result = resources.map((resource) => ({ ...resource, availability: evaluatePlaneaIAResourceAvailability({ quantityAvailable: resource.quantityAvailable, availabilityStatus: resource.availabilityStatus, maintenanceStartsAt: resource.maintenanceStartsAt, maintenanceEndsAt: resource.maintenanceEndsAt, reservedQuantity: reservedByResource.get(resource.id) ?? 0, requestedQuantity: input.requestedQuantities?.[String(resource.id)] ?? 0, neededFrom: input.neededFrom, neededUntil: input.neededUntil }) }));
  if (input.actorId) {
    const changes = { resourceCount: result.length, requestedResourceCount: input.resourceIds?.length ?? 0, hasDateRange: Boolean(input.neededFrom && input.neededUntil) };
    assertPlaneaIAAuditChangesSafe(changes);
    await prisma.auditEvent.create({ data: { actorId: input.actorId, institutionId: input.institutionId, action: "PLANEAIA_RESOURCE_AVAILABILITY_CONSULTED", resourceType: "PlaneaIAResourceItem", result: "SUCCESS", changes } });
  }
  return result;
}
