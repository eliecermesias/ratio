import { prisma } from "@/lib/prisma";
import type { ResponsibilityAssignmentStatus, ResponsibilityScopeType } from "@/generated/prisma/client";
import { authorizeInstitutionalAction } from "@/lib/institutional-authorization";

type Scope = { type: ResponsibilityScopeType; id?: number | null };

async function assertScopeBelongsToInstitution(institutionId: number, scope: Scope) {
  if (scope.type === "INSTITUTION") {
    if (scope.id !== null && scope.id !== undefined && scope.id !== institutionId) throw new Error("El alcance institucional no pertenece a la IES.");
    return;
  }
  if (!scope.id || ["GROUP", "ACADEMIC_PERIOD"].includes(scope.type)) throw new Error("El alcance seleccionado no está disponible.");
  const matches = scope.type === "PROGRAM"
    ? await prisma.academicProgramCatalogEntry.count({ where: { id: scope.id, institutionId } })
    : scope.type === "FACULTY"
      ? await prisma.academicFaculty.count({ where: { id: scope.id, institutionId, isEnabled: true } })
      : scope.type === "COURSE"
      ? await prisma.academicCourseCatalog.count({ where: { id: scope.id, institutionId } })
      : scope.type === "DOCUMENT"
        ? await prisma.courseCurricularDocument.count({ where: { id: scope.id, institutionId } })
        : 0;
  if (!matches) throw new Error("El recurso no pertenece a la institución indicada.");
}

async function canDelegate(actorId: number, institutionId: number) {
  const [globalPermission, delegated] = await Promise.all([
    prisma.userGlobalRole.findFirst({ where: { userId: actorId, role: { permissions: { some: { permission: { code: "responsibility.delegate" } } } } }, select: { id: true } }),
    authorizeInstitutionalAction(actorId, "responsibility.delegate", { institutionId }).catch(() => null),
  ]);
  return Boolean(globalPermission || delegated);
}

export async function createResponsibilityAssignment(input: {
  actorId: number;
  userId: number;
  institutionId: number;
  responsibility: string;
  scope: Scope;
  startsAt?: Date;
  endsAt?: Date | null;
}) {
  if (!(await canDelegate(input.actorId, input.institutionId))) throw new Error("No tienes permiso para delegar responsabilidades en esta IES.");
  await assertScopeBelongsToInstitution(input.institutionId, input.scope);
  const responsibility = await prisma.institutionalResponsibility.findUnique({ where: { code: input.responsibility }, select: { id: true } });
  if (!responsibility) throw new Error("La responsabilidad no está configurada.");
  const membership = await prisma.userInstitution.findFirst({ where: { userId: input.userId, institutionId: input.institutionId, isActive: true, isArchived: false }, select: { id: true } });
  if (!membership) throw new Error("El usuario no tiene una membresía institucional activa.");
  const assignment = await prisma.responsibilityAssignment.create({ data: { userId: input.userId, institutionId: input.institutionId, responsibilityId: responsibility.id, scopeType: input.scope.type, scopeId: input.scope.id ?? null, startsAt: input.startsAt ?? new Date(), endsAt: input.endsAt ?? null, assignedById: input.actorId } });
  await prisma.auditEvent.create({ data: { actorId: input.actorId, institutionId: input.institutionId, responsibilityId: responsibility.id, action: "RESPONSIBILITY_ASSIGNED", resourceType: "ResponsibilityAssignment", resourceId: String(assignment.id), result: "SUCCESS", changes: { userId: input.userId, scopeType: input.scope.type, scopeId: input.scope.id ?? null } } });
  return assignment;
}

export async function updateResponsibilityAssignment(input: { actorId: number; assignmentId: number; status?: ResponsibilityAssignmentStatus; startsAt?: Date; endsAt?: Date | null; scope?: Scope }) {
  const current = await prisma.responsibilityAssignment.findUnique({ where: { id: input.assignmentId }, select: { id: true, institutionId: true, responsibilityId: true, scopeType: true, scopeId: true } });
  if (!current) throw new Error("La asignación no existe.");
  if (!(await canDelegate(input.actorId, current.institutionId))) throw new Error("No tienes permiso para modificar esta asignación.");
  if (input.scope) await assertScopeBelongsToInstitution(current.institutionId, input.scope);
  const assignment = await prisma.responsibilityAssignment.update({ where: { id: input.assignmentId }, data: { status: input.status, startsAt: input.startsAt, endsAt: input.endsAt, scopeType: input.scope?.type, scopeId: input.scope?.id } });
  await prisma.auditEvent.create({ data: { actorId: input.actorId, institutionId: current.institutionId, responsibilityId: current.responsibilityId, action: input.status === "REVOKED" ? "RESPONSIBILITY_REVOKED" : "RESPONSIBILITY_UPDATED", resourceType: "ResponsibilityAssignment", resourceId: String(assignment.id), result: "SUCCESS", changes: { status: input.status ?? null, scope: input.scope ?? null } } });
  return assignment;
}
