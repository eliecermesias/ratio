import type {
  PlaneaIAResourceAvailabilityStatus,
  PlaneaIAResourceCategory,
  PlaneaIASpaceStatus,
  PlaneaIASpaceType,
} from "../../generated/prisma/client.ts";
import { isPlatformOperator } from "../catalog/access.ts";
import { prisma } from "../prisma.ts";
import { resolveInstitutionalContext } from "../institutional-authorization.ts";

async function assertInventoryManager(actorId: number, institutionId: number) {
  if (await isPlatformOperator(actorId)) return;
  await resolveInstitutionalContext(actorId, institutionId);
  const programs = await prisma.academicProgramCatalogEntry.findMany({
    where: { institutionId, isEnabled: true, officialStatus: "ACTIVE" },
    select: { id: true },
  });
  const programIds = programs.map((program) => program.id);
  if (!programIds.length)
    throw new Error("No hay programas activos para administrar el inventario.");
  const [direct, profile] = await Promise.all([
    prisma.responsibilityAssignment.findFirst({
      where: {
        userId: actorId,
        institutionId,
        status: "ACTIVE",
        scopeType: "PROGRAM",
        scopeId: { in: programIds },
        responsibility: { code: "DIRECTOR_PROGRAMA", isActive: true },
      },
      select: { id: true },
    }),
    prisma.userSecurityProfileAssignment.findFirst({
      where: {
        userId: actorId,
        institutionId,
        status: "ACTIVE",
        scopeType: "PROGRAM",
        scopeId: { in: programIds },
        profile: {
          type: "INSTITUTIONAL",
          status: "ACTIVE",
          responsibilities: {
            some: {
              responsibility: { code: "DIRECTOR_PROGRAMA", isActive: true },
            },
          },
        },
      },
      select: { id: true },
    }),
  ]);
  if (!direct && !profile)
    throw new Error(
      "Solo superadmin y director de programa pueden administrar espacios y recursos.",
    );
}

export async function listPlaneaIAInventory(institutionId: number) {
  const [spaces, resources] = await Promise.all([
    prisma.planeaIASpace.findMany({
      where: { institutionId },
      orderBy: [{ status: "asc" }, { type: "asc" }, { name: "asc" }],
      select: {
        id: true,
        code: true,
        name: true,
        type: true,
        capacity: true,
        locationLabel: true,
        status: true,
      },
    }),
    prisma.planeaIAResourceItem.findMany({
      where: { institutionId },
      orderBy: [{ category: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        category: true,
        unit: true,
        quantityAvailable: true,
        availabilityStatus: true,
        maintenanceStartsAt: true,
        maintenanceEndsAt: true,
      },
    }),
  ]);
  return { spaces, resources };
}

export async function createPlaneaIASpace(input: {
  actorId: number;
  institutionId: number;
  code?: string | null;
  name: string;
  type: PlaneaIASpaceType;
  capacity?: number | null;
  locationLabel?: string | null;
}) {
  await assertInventoryManager(input.actorId, input.institutionId);
  if (
    !input.name.trim() ||
    ![
      "CLASSROOM",
      "LABORATORY",
      "SPORTS",
      "COURT",
      "POOL",
      "GYM",
      "AUDITORIUM",
      "MUSIC",
    ].includes(input.type)
  )
    throw new Error("Completa el nombre y tipo del espacio.");
  if (
    input.capacity !== null &&
    input.capacity !== undefined &&
    (!Number.isInteger(input.capacity) || input.capacity < 1)
  )
    throw new Error("La capacidad debe ser un número entero positivo.");
  const space = await prisma.planeaIASpace.create({
    data: {
      institutionId: input.institutionId,
      code: input.code?.trim() || null,
      name: input.name.trim(),
      type: input.type,
      capacity: input.capacity ?? null,
      locationLabel: input.locationLabel?.trim() || null,
      createdById: input.actorId,
    },
  });
  await prisma.auditEvent.create({
    data: {
      actorId: input.actorId,
      institutionId: input.institutionId,
      action: "PLANEAIA_SPACE_CREATED",
      resourceType: "PlaneaIASpace",
      resourceId: String(space.id),
      result: "SUCCESS",
      changes: { type: input.type },
    },
  });
  return space;
}

export async function updatePlaneaIASpace(input: {
  actorId: number;
  institutionId: number;
  spaceId: number;
  code?: string | null;
  name: string;
  type: PlaneaIASpaceType;
  capacity?: number | null;
  locationLabel?: string | null;
  status: PlaneaIASpaceStatus;
}) {
  await assertInventoryManager(input.actorId, input.institutionId);
  if (
    !input.name.trim() ||
    ![
      "CLASSROOM",
      "LABORATORY",
      "SPORTS",
      "COURT",
      "POOL",
      "GYM",
      "AUDITORIUM",
      "MUSIC",
    ].includes(input.type) ||
    !["ACTIVE", "INACTIVE", "MAINTENANCE"].includes(input.status)
  )
    throw new Error("Los datos del espacio no son válidos.");
  const current = await prisma.planeaIASpace.findFirst({
    where: { id: input.spaceId, institutionId: input.institutionId },
    select: { id: true },
  });
  if (!current) throw new Error("El espacio no pertenece a la IES activa.");
  return prisma.planeaIASpace.update({
    where: { id: current.id },
    data: {
      code: input.code?.trim() || null,
      name: input.name.trim(),
      type: input.type,
      capacity: input.capacity ?? null,
      locationLabel: input.locationLabel?.trim() || null,
      status: input.status,
      updatedById: input.actorId,
    },
  });
}

export async function archivePlaneaIASpace(input: {
  actorId: number;
  institutionId: number;
  spaceId: number;
}) {
  await assertInventoryManager(input.actorId, input.institutionId);
  const current = await prisma.planeaIASpace.findFirst({
    where: { id: input.spaceId, institutionId: input.institutionId },
    select: { id: true },
  });
  if (!current) throw new Error("El espacio no pertenece a la IES activa.");
  return prisma.planeaIASpace.update({
    where: { id: current.id },
    data: { status: "INACTIVE", updatedById: input.actorId },
  });
}

export async function createPlaneaIAResource(input: {
  actorId: number;
  institutionId: number;
  name: string;
  category: PlaneaIAResourceCategory;
  unit: string;
  quantityAvailable?: number | null;
  availabilityStatus?: PlaneaIAResourceAvailabilityStatus;
}) {
  await assertInventoryManager(input.actorId, input.institutionId);
  if (!input.name.trim() || !input.unit.trim())
    throw new Error("Completa el nombre y la unidad del recurso.");
  if (
    input.quantityAvailable !== null &&
    input.quantityAvailable !== undefined &&
    (!Number.isInteger(input.quantityAvailable) || input.quantityAvailable < 0)
  )
    throw new Error("La cantidad disponible no puede ser negativa.");
  const resource = await prisma.planeaIAResourceItem.create({
    data: {
      institutionId: input.institutionId,
      name: input.name.trim(),
      category: input.category,
      unit: input.unit.trim(),
      quantityAvailable: input.quantityAvailable ?? null,
      availabilityStatus: input.availabilityStatus ?? "AVAILABLE",
    },
  });
  await prisma.auditEvent.create({
    data: {
      actorId: input.actorId,
      institutionId: input.institutionId,
      action: "PLANEAIA_RESOURCE_CREATED",
      resourceType: "PlaneaIAResourceItem",
      resourceId: String(resource.id),
      result: "SUCCESS",
      changes: { category: input.category },
    },
  });
  return resource;
}

export async function updatePlaneaIAResource(input: {
  actorId: number;
  institutionId: number;
  resourceId: number;
  name: string;
  category: PlaneaIAResourceCategory;
  unit: string;
  quantityAvailable?: number | null;
  availabilityStatus: PlaneaIAResourceAvailabilityStatus;
}) {
  await assertInventoryManager(input.actorId, input.institutionId);
  if (
    !input.name.trim() ||
    !input.unit.trim() ||
    !["AVAILABLE", "PARTIAL", "UNAVAILABLE", "MAINTENANCE"].includes(
      input.availabilityStatus,
    )
  )
    throw new Error("Los datos del recurso no son válidos.");
  const current = await prisma.planeaIAResourceItem.findFirst({
    where: { id: input.resourceId, institutionId: input.institutionId },
    select: { id: true },
  });
  if (!current) throw new Error("El recurso no pertenece a la IES activa.");
  return prisma.planeaIAResourceItem.update({
    where: { id: current.id },
    data: {
      name: input.name.trim(),
      category: input.category,
      unit: input.unit.trim(),
      quantityAvailable: input.quantityAvailable ?? null,
      availabilityStatus: input.availabilityStatus,
    },
  });
}

export async function archivePlaneaIAResource(input: {
  actorId: number;
  institutionId: number;
  resourceId: number;
}) {
  await assertInventoryManager(input.actorId, input.institutionId);
  const current = await prisma.planeaIAResourceItem.findFirst({
    where: { id: input.resourceId, institutionId: input.institutionId },
    select: { id: true },
  });
  if (!current) throw new Error("El recurso no pertenece a la IES activa.");
  return prisma.planeaIAResourceItem.update({
    where: { id: current.id },
    data: { availabilityStatus: "UNAVAILABLE" },
  });
}

export async function canManagePlaneaIAInventory(
  actorId: number,
  institutionId: number,
) {
  try {
    await assertInventoryManager(actorId, institutionId);
    return true;
  } catch {
    return false;
  }
}
