import { prisma } from "@/lib/prisma";
import { isWithinDates, scopeMatches, type ScopeInput } from "@/lib/institutional-authorization-policy";

export type InstitutionalAction =
  | "curricular.read"
  | "curricular.read_assigned"
  | "curricular.edit"
  | "curricular.review"
  | "curricular.publish"
  | "curricular.support"
  | "teaching.assign"
  | "responsibility.delegate"
  | "security.access.read"
  | "security.users.read"
  | "security.users.manage"
  | "security.profiles.read"
  | "security.profiles.manage"
  | "security.responsibilities.read"
  | "security.responsibilities.manage"
  | "security.audit.read";

const activeStatuses = { status: "ACTIVE" as const };

export async function getEffectiveInstitutionalPermissions(userId: number) {
  const context = await prisma.userActiveContext.findUnique({ where: { userId }, select: { activeInstitutionId: true } });
  if (!context) return new Set<string>();
  const [responsibilities, profiles, teaching] = await Promise.all([
    prisma.responsibilityAssignment.findMany({ where: { userId, institutionId: context.activeInstitutionId, ...activeStatuses }, select: { startsAt: true, endsAt: true, responsibility: { select: { permissions: true, permissionLinks: { select: { permission: { select: { code: true } } } } } } } }),
    prisma.userSecurityProfileAssignment.findMany({ where: { userId, institutionId: context.activeInstitutionId, ...activeStatuses, profile: { status: "ACTIVE", type: "INSTITUTIONAL" } }, select: { startsAt: true, endsAt: true, scopeType: true, scopeId: true, profile: { select: { responsibilities: { select: { responsibility: { select: { permissions: true, permissionLinks: { select: { permission: { select: { code: true } } } } } } } } } } } }),
    prisma.teachingAssignment.count({ where: { userId, institutionId: context.activeInstitutionId, ...activeStatuses } }),
  ]);
  const now = new Date();
  const permissions = new Set<string>();
  for (const assignment of responsibilities) if (isWithinDates(assignment.startsAt, assignment.endsAt, now)) {
    for (const permission of assignment.responsibility.permissions) permissions.add(permission);
    for (const link of assignment.responsibility.permissionLinks) permissions.add(link.permission.code);
  }
  for (const assignment of profiles) if (isWithinDates(assignment.startsAt, assignment.endsAt, now) && scopeMatches(assignment.scopeType ?? "INSTITUTION", assignment.scopeId, { institutionId: context.activeInstitutionId })) for (const profileResponsibility of assignment.profile.responsibilities) {
    for (const permission of profileResponsibility.responsibility.permissions) permissions.add(permission);
    for (const link of profileResponsibility.responsibility.permissionLinks) permissions.add(link.permission.code);
  }
  if (teaching > 0) permissions.add("curricular.read_assigned");
  return permissions;
}

async function writeDenied(userId: number, resource: ScopeInput, action: InstitutionalAction, reason: string) {
  await prisma.auditEvent.create({
    data: {
      actorId: userId,
      institutionId: resource.institutionId,
      action: "INSTITUTIONAL_AUTHORIZATION_DENIED",
      resourceType: resource.documentId ? "CourseCurricularDocument" : resource.courseId ? "AcademicCourseCatalog" : "AcademicProgramCatalogEntry",
      resourceId: String(resource.documentId ?? resource.courseId ?? resource.programId ?? resource.institutionId),
      result: "DENIED",
      changes: { action, reason },
    },
  });
}

export async function resolveInstitutionalContext(userId: number, institutionId: number) {
  const [user, context, membership] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { accountMode: true, corporateInstitutionId: true } }),
    prisma.userActiveContext.findUnique({ where: { userId }, select: { activeInstitutionId: true } }),
    prisma.userInstitution.findFirst({
      where: { userId, institutionId, isActive: true, isArchived: false, institution: { isEnabled: true, officialStatus: "ACTIVE" } },
      select: { id: true },
    }),
  ]);
  const corporateMismatch = user?.accountMode === "CORPORATE" && user.corporateInstitutionId !== institutionId;
  if (!user || !context || context.activeInstitutionId !== institutionId || corporateMismatch || !membership) {
    await writeDenied(userId, { institutionId }, "curricular.read", "contexto institucional inválido");
    throw new Error("El contexto institucional no está autorizado.");
  }
  return { userId, institutionId, membershipId: membership.id };
}

async function hasResponsibility(userId: number, action: InstitutionalAction, resource: ScopeInput, now: Date) {
  const assignments = await prisma.responsibilityAssignment.findMany({
    where: { userId, institutionId: resource.institutionId, ...activeStatuses, responsibility: { OR: [{ permissions: { has: action } }, { permissionLinks: { some: { permission: { code: action } } } }] } },
    select: { id: true, responsibilityId: true, scopeType: true, scopeId: true, startsAt: true, endsAt: true },
  });
  const direct = assignments.find((assignment) => isWithinDates(assignment.startsAt, assignment.endsAt, now) && scopeMatches(assignment.scopeType, assignment.scopeId, resource));
  if (direct) return direct;
  const profiles = await prisma.userSecurityProfileAssignment.findMany({
    where: { userId, institutionId: resource.institutionId, ...activeStatuses, profile: { status: "ACTIVE", type: "INSTITUTIONAL", responsibilities: { some: { responsibility: { OR: [{ permissions: { has: action } }, { permissionLinks: { some: { permission: { code: action } } } }] } } } } },
    select: { id: true, scopeType: true, scopeId: true, startsAt: true, endsAt: true, profile: { select: { responsibilities: { where: { responsibility: { OR: [{ permissions: { has: action } }, { permissionLinks: { some: { permission: { code: action } } } }] } }, select: { responsibilityId: true } } } } },
  });
  const profile = profiles.find((assignment) => isWithinDates(assignment.startsAt, assignment.endsAt, now) && scopeMatches(assignment.scopeType ?? "INSTITUTION", assignment.scopeId, resource));
  if (!profile) return null;
  const responsibilityId = profile.profile.responsibilities[0]?.responsibilityId;
  return responsibilityId ? { id: profile.id, responsibilityId, scopeType: profile.scopeType ?? "INSTITUTION", scopeId: profile.scopeId, startsAt: profile.startsAt, endsAt: profile.endsAt } : null;
}

async function hasTeachingRead(userId: number, resource: ScopeInput, now: Date) {
  if (!resource.programId || !resource.courseId) return null;
  const assignments = await prisma.teachingAssignment.findMany({
    where: { userId, institutionId: resource.institutionId, programId: resource.programId, courseId: resource.courseId, ...activeStatuses },
    select: { id: true, startsAt: true, endsAt: true },
  });
  return assignments.find((assignment) => isWithinDates(assignment.startsAt, assignment.endsAt, now)) ?? null;
}

export async function authorizeInstitutionalAction(userId: number, action: InstitutionalAction, resource: ScopeInput) {
  const now = new Date();
  const platformRoles = await prisma.$queryRawUnsafe<Array<{ id: number }>>(
    `SELECT ugr."Id" AS id
       FROM public.user_global_roles ugr
       INNER JOIN public.global_roles gr ON gr."Id" = ugr."GlobalRole_Id"
      WHERE ugr."User_Id" = ${userId}
        AND gr.code IN ('SUPERADMIN', 'DEVELOPER')
      LIMIT 1`,
  );
  const developmentBootstrapOperator = process.env.NODE_ENV !== "production" && userId === 1;
  const platformOperator = platformRoles.length > 0 || developmentBootstrapOperator;
  if (platformOperator) {
    const institution = await prisma.institution.findFirst({ where: { id: resource.institutionId, isEnabled: true, officialStatus: "ACTIVE" }, select: { id: true } });
    if (!institution) throw new Error("La institución no está disponible.");
  } else {
    await resolveInstitutionalContext(userId, resource.institutionId);
  }
  const responsibility = platformOperator ? null : await hasResponsibility(userId, action, resource, now);
  const assignedRead = platformOperator ? null : action === "curricular.read_assigned" || action === "curricular.read" ? await hasTeachingRead(userId, resource, now) : null;
  if (!platformOperator && !responsibility && !assignedRead) {
    await writeDenied(userId, resource, action, platformOperator ? "operador de plataforma no identificado" : "sin responsabilidad o asignación vigente");
    throw new Error("No tienes una responsabilidad o asignación vigente para esta operación.");
  }
  await prisma.auditEvent.create({
    data: {
      actorId: userId,
      institutionId: resource.institutionId,
      responsibilityId: responsibility?.responsibilityId,
      action: "INSTITUTIONAL_AUTHORIZATION_ALLOWED",
      resourceType: resource.documentId ? "CourseCurricularDocument" : resource.courseId ? "AcademicCourseCatalog" : "AcademicProgramCatalogEntry",
      resourceId: String(resource.documentId ?? resource.courseId ?? resource.programId ?? resource.institutionId),
      result: "SUCCESS",
      changes: { action, viaTeachingAssignment: Boolean(assignedRead), viaPlatformOperator: platformOperator },
    },
  });
  return { responsibility, teachingAssignment: assignedRead, superadmin: platformOperator, institutionId: resource.institutionId };
}

export async function requireInstitutionalProgramAction(userId: number, programId: number, action: InstitutionalAction = "curricular.read_assigned", courseId?: number) {
  const program = await prisma.academicProgramCatalogEntry.findFirst({
    where: { id: programId, isEnabled: true, officialStatus: "ACTIVE" },
    select: { id: true, institutionId: true },
  });
  if (!program) {
    await writeDenied(userId, { institutionId: -1, programId }, action, "programa inexistente o inactivo");
    throw new Error("El programa no está disponible.");
  }
  const authorization = await authorizeInstitutionalAction(userId, action, { institutionId: program.institutionId, programId, courseId });
  return { ...program, ...authorization };
}
