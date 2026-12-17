import type {
  ResponsibilityAssignmentStatus,
  ResponsibilityScopeType,
  SecurityProfileStatus,
  SecurityProfileType,
} from "@/generated/prisma/client";
import { authorizeInstitutionalAction } from "@/lib/institutional-authorization";
import { prisma } from "@/lib/prisma";

const responsibilityCodePattern = /^[A-Z][A-Z0-9_\-]{2,79}$/;

export async function listSecurityPermissions() {
  return prisma.permission.findMany({ orderBy: { code: "asc" }, select: { id: true, code: true, description: true } });
}

export async function createInstitutionalResponsibility(input: { actorId: number; institutionId: number; code: string; name: string; description: string; permissionIds: number[] }) {
  await authorizeInstitutionalAction(input.actorId, "security.responsibilities.manage", { institutionId: input.institutionId });
  const code = input.code.trim().toUpperCase();
  const name = input.name.trim();
  const description = input.description.trim();
  if (!responsibilityCodePattern.test(code) || name.length < 3 || description.length < 3) throw new Error("El código, nombre y descripción de la responsabilidad no son válidos.");
  const duplicate = await prisma.institutionalResponsibility.findUnique({ where: { code }, select: { id: true } });
  if (duplicate) throw new Error("Ya existe una responsabilidad con ese código.");
  const permissionIds = [...new Set(input.permissionIds)];
  const permissions = await prisma.permission.findMany({ where: { id: { in: permissionIds } }, select: { id: true } });
  if (permissions.length !== permissionIds.length) throw new Error("Uno o más permisos no existen.");
  const responsibility = await prisma.institutionalResponsibility.create({ data: { code, name, description, isActive: true, permissionLinks: { create: permissionIds.map((permissionId) => ({ permissionId })) } } });
  await prisma.auditEvent.create({ data: { actorId: input.actorId, institutionId: input.institutionId, responsibilityId: responsibility.id, action: "SECURITY_RESPONSIBILITY_CREATED", resourceType: "InstitutionalResponsibility", resourceId: String(responsibility.id), result: "SUCCESS", changes: { code, permissionIds } } });
  return responsibility;
}

export async function updateInstitutionalResponsibility(input: { actorId: number; institutionId: number; responsibilityId: number; code: string; name: string; description: string; isActive: boolean }) {
  await authorizeInstitutionalAction(input.actorId, "security.responsibilities.manage", { institutionId: input.institutionId });
  const code = input.code.trim().toUpperCase();
  if (!responsibilityCodePattern.test(code) || input.name.trim().length < 3 || input.description.trim().length < 3) throw new Error("El código, nombre y descripción de la responsabilidad no son válidos.");
  const current = await prisma.institutionalResponsibility.findUnique({ where: { id: input.responsibilityId }, select: { id: true, code: true, isActive: true } });
  if (!current) throw new Error("La responsabilidad no existe.");
  const duplicate = await prisma.institutionalResponsibility.findFirst({ where: { code, id: { not: current.id } }, select: { id: true } });
  if (duplicate) throw new Error("Ya existe una responsabilidad con ese código.");
  const responsibility = await prisma.institutionalResponsibility.update({ where: { id: current.id }, data: { code, name: input.name.trim(), description: input.description.trim(), isActive: input.isActive } });
  await prisma.auditEvent.create({ data: { actorId: input.actorId, institutionId: input.institutionId, responsibilityId: responsibility.id, action: "SECURITY_RESPONSIBILITY_UPDATED", resourceType: "InstitutionalResponsibility", resourceId: String(responsibility.id), result: "SUCCESS", changes: { previousCode: current.code, code, isActive: input.isActive } } });
  return responsibility;
}

export async function syncResponsibilityPermissions(input: { actorId: number; institutionId: number; responsibilityId: number; permissionIds: number[] }) {
  await authorizeInstitutionalAction(input.actorId, "security.responsibilities.manage", { institutionId: input.institutionId });
  const permissionIds = [...new Set(input.permissionIds)];
  const [responsibility, permissions, current] = await Promise.all([
    prisma.institutionalResponsibility.findUnique({ where: { id: input.responsibilityId }, select: { id: true, isActive: true } }),
    prisma.permission.findMany({ where: { id: { in: permissionIds } }, select: { id: true } }),
    prisma.responsibilityPermission.findMany({ where: { responsibilityId: input.responsibilityId }, select: { permissionId: true } }),
  ]);
  if (!responsibility || !responsibility.isActive) throw new Error("La responsabilidad no está activa.");
  if (permissions.length !== permissionIds.length) throw new Error("Uno o más permisos no existen.");
  const selected = new Set(permissionIds);
  const currentIds = new Set(current.map((item) => item.permissionId));
  await prisma.$transaction(async (tx) => {
    await tx.responsibilityPermission.deleteMany({ where: { responsibilityId: input.responsibilityId, permissionId: { notIn: permissionIds } } });
    await tx.responsibilityPermission.createMany({ data: permissionIds.filter((permissionId) => !currentIds.has(permissionId)).map((permissionId) => ({ responsibilityId: input.responsibilityId, permissionId })), skipDuplicates: true });
  }, { isolationLevel: "Serializable" });
  await prisma.auditEvent.create({ data: { actorId: input.actorId, institutionId: input.institutionId, responsibilityId: input.responsibilityId, action: "SECURITY_RESPONSIBILITY_PERMISSIONS_SYNCED", resourceType: "ResponsibilityPermission", resourceId: String(input.responsibilityId), result: "SUCCESS", changes: { permissionIds: [...selected], added: permissionIds.filter((id) => !currentIds.has(id)), removed: current.filter((item) => !selected.has(item.permissionId)).map((item) => item.permissionId) } } });
}

export async function syncProfileResponsibilities(input: { actorId: number; institutionId: number; profileId: number; responsibilityIds: number[] }) {
  await authorizeInstitutionalAction(input.actorId, "security.responsibilities.manage", { institutionId: input.institutionId });
  const responsibilityIds = [...new Set(input.responsibilityIds)];
  const [profile, responsibilities, current] = await Promise.all([
    prisma.securityProfile.findFirst({ where: { id: input.profileId, type: "INSTITUTIONAL", status: "ACTIVE", OR: [{ institutionId: input.institutionId }, { institutionId: null }] }, select: { id: true } }),
    prisma.institutionalResponsibility.findMany({ where: { id: { in: responsibilityIds }, isActive: true }, select: { id: true } }),
    prisma.profileResponsibility.findMany({ where: { profileId: input.profileId }, select: { responsibilityId: true } }),
  ]);
  if (!profile) throw new Error("El perfil institucional no pertenece a la IES activa.");
  if (!responsibilityIds.length) throw new Error("El perfil debe tener al menos una responsabilidad.");
  if (responsibilities.length !== responsibilityIds.length) throw new Error("Una o más responsabilidades no están activas o no existen.");
  const selected = new Set(responsibilityIds);
  const currentIds = new Set(current.map((item) => item.responsibilityId));
  await prisma.$transaction(async (tx) => {
    await tx.profileResponsibility.deleteMany({ where: { profileId: input.profileId, responsibilityId: { notIn: responsibilityIds } } });
    await tx.profileResponsibility.createMany({ data: responsibilityIds.filter((id) => !currentIds.has(id)).map((responsibilityId) => ({ profileId: input.profileId, responsibilityId })), skipDuplicates: true });
  }, { isolationLevel: "Serializable" });
  await prisma.auditEvent.create({ data: { actorId: input.actorId, institutionId: input.institutionId, action: "SECURITY_PROFILE_RESPONSIBILITIES_SYNCED", resourceType: "ProfileResponsibility", resourceId: String(input.profileId), result: "SUCCESS", changes: { profileId: input.profileId, responsibilityIds: [...selected], added: responsibilityIds.filter((id) => !currentIds.has(id)), removed: current.filter((item) => !selected.has(item.responsibilityId)).map((item) => item.responsibilityId) } } });
}

export async function getSecurityAccess(userId: number) {
  const context = await prisma.userActiveContext.findUnique({
    where: { userId },
    select: {
      activeInstitutionId: true,
      activeInstitution: { select: { id: true, officialName: true } },
    },
  });
  if (!context)
    return {
      institution: null,
      profiles: [],
      responsibilities: [],
      permissions: [] as string[],
    };
  const [profiles, responsibilities] = await Promise.all([
    prisma.userSecurityProfileAssignment.findMany({
      where: {
        userId,
        institutionId: context.activeInstitutionId,
        status: "ACTIVE",
        profile: { status: "ACTIVE", responsibilities: { some: { responsibility: { isActive: true } } } },
      },
      orderBy: { profile: { name: "asc" } },
      select: {
        startsAt: true,
        endsAt: true,
        status: true,
        scopeType: true,
        scopeId: true,
        profile: {
          select: {
            code: true,
            name: true,
            type: true,
              responsibilities: {
                where: { responsibility: { isActive: true } },
                select: {
                  responsibility: {
                    select: {
                      code: true,
                      name: true,
                      permissionLinks: {
                        select: { permission: { select: { code: true } } },
                      },
                    },
                  },
                },
            },
          },
        },
      },
    }),
    prisma.responsibilityAssignment.findMany({
      where: {
        userId,
        institutionId: context.activeInstitutionId,
        status: "ACTIVE",
        responsibility: { isActive: true },
      },
      orderBy: { responsibility: { name: "asc" } },
      select: {
        startsAt: true,
        endsAt: true,
        status: true,
        scopeType: true,
        scopeId: true,
        responsibility: {
          select: {
            code: true,
            name: true,
            permissionLinks: {
              select: { permission: { select: { code: true } } },
            },
          },
        },
      },
    }),
  ]);
  const permissions = new Set<string>();
  for (const assignment of profiles)
    for (const item of assignment.profile.responsibilities)
      for (const link of item.responsibility.permissionLinks)
        permissions.add(link.permission.code);
  for (const assignment of responsibilities)
    for (const link of assignment.responsibility.permissionLinks)
      permissions.add(link.permission.code);
  return {
    institution: context.activeInstitution,
    profiles,
    responsibilities,
    permissions: [...permissions].sort(),
  };
}

export async function createInstitutionalSecurityProfile(input: {
  actorId: number;
  institutionId: number;
  code: string;
  name: string;
  description?: string;
  responsibilityIds: number[];
}) {
  await authorizeInstitutionalAction(
    input.actorId,
    "security.profiles.manage",
    { institutionId: input.institutionId },
  );
  const profile = await prisma.securityProfile.create({
    data: {
      code: input.code.trim(),
      name: input.name.trim(),
      description: input.description?.trim() || null,
      type: "INSTITUTIONAL" as SecurityProfileType,
      institutionId: null,
      responsibilities: {
        create: input.responsibilityIds.map((responsibilityId) => ({
          responsibilityId,
        })),
      },
    },
    include: { responsibilities: { select: { responsibilityId: true } } },
  });
  await prisma.auditEvent.create({
    data: {
      actorId: input.actorId,
      institutionId: input.institutionId,
      action: "SECURITY_PROFILE_CREATED",
      resourceType: "SecurityProfile",
      resourceId: String(profile.id),
      result: "SUCCESS",
      changes: {
        code: profile.code,
        responsibilityIds: input.responsibilityIds,
      },
    },
  });
  return profile;
}

export async function updateInstitutionalSecurityProfile(input: { actorId: number; institutionId: number; profileId: number; code: string; name: string; description?: string }) {
  await authorizeInstitutionalAction(input.actorId, "security.profiles.manage", { institutionId: input.institutionId });
  const code = input.code.trim().toUpperCase();
  const name = input.name.trim();
  if (!/^[A-Z][A-Z0-9_\-]{2,79}$/.test(code) || name.length < 3) throw new Error("El código y el nombre del perfil no son válidos.");
  const current = await prisma.securityProfile.findFirst({ where: { id: input.profileId, type: "INSTITUTIONAL", OR: [{ institutionId: input.institutionId }, { institutionId: null }] }, select: { id: true, code: true } });
  if (!current) throw new Error("El perfil no pertenece al catálogo institucional.");
  const duplicate = await prisma.securityProfile.findFirst({ where: { code, id: { not: input.profileId } }, select: { id: true } });
  if (duplicate) throw new Error("Ya existe un perfil con ese código.");
  const profile = await prisma.securityProfile.update({ where: { id: input.profileId }, data: { code, name, description: input.description?.trim() || null } });
  await prisma.auditEvent.create({ data: { actorId: input.actorId, institutionId: input.institutionId, action: "SECURITY_PROFILE_UPDATED", resourceType: "SecurityProfile", resourceId: String(profile.id), result: "SUCCESS", changes: { previousCode: current.code, code, name } } });
  return profile;
}

export async function deleteInstitutionalSecurityProfile(input: { actorId: number; institutionId: number; profileId: number }) {
  await authorizeInstitutionalAction(input.actorId, "security.profiles.manage", { institutionId: input.institutionId });
  const profile = await prisma.securityProfile.findFirst({ where: { id: input.profileId, type: "INSTITUTIONAL", OR: [{ institutionId: input.institutionId }, { institutionId: null }] }, select: { id: true, code: true } });
  if (!profile) throw new Error("El perfil no pertenece al catálogo institucional.");
  const assignments = await prisma.userSecurityProfileAssignment.count({ where: { profileId: profile.id } });
  if (assignments) throw new Error("No se puede eliminar un perfil con asignaciones históricas. Desactívalo para conservar la trazabilidad.");
  await prisma.securityProfile.delete({ where: { id: profile.id } });
  await prisma.auditEvent.create({ data: { actorId: input.actorId, institutionId: input.institutionId, action: "SECURITY_PROFILE_DELETED", resourceType: "SecurityProfile", resourceId: String(profile.id), result: "SUCCESS", changes: { code: profile.code } } });
}

export async function assignSecurityProfile(input: {
  actorId: number;
  userId: number;
  profileId: number;
  institutionId: number;
  scopeType?: ResponsibilityScopeType;
  scopeId?: number | null;
  startsAt?: Date;
  endsAt?: Date | null;
}) {
  if (input.actorId === input.userId)
    throw new Error("No puedes asignarte un perfil a ti mismo.");
  await authorizeInstitutionalAction(
    input.actorId,
    "security.profiles.manage",
    { institutionId: input.institutionId },
  );
  const [profile, membership] = await Promise.all([
    prisma.securityProfile.findFirst({
      where: {
        id: input.profileId,
        type: "INSTITUTIONAL",
        status: "ACTIVE",
        OR: [{ institutionId: input.institutionId }, { institutionId: null }],
      },
      select: {
        id: true,
        institutionId: true,
        responsibilities: {
          select: { responsibility: { select: { code: true } } },
        },
      },
    }),
    prisma.userInstitution.findFirst({
      where: {
        userId: input.userId,
        institutionId: input.institutionId,
        isActive: true,
        isArchived: false,
      },
      select: { id: true },
    }),
  ]);
  if (!profile || !membership)
    throw new Error(
      "El perfil o el usuario no pertenecen a la IES seleccionada.",
    );
  const existingAssignment =
    await prisma.userSecurityProfileAssignment.findFirst({
      where: {
        userId: input.userId,
        profileId: profile.id,
        institutionId: input.institutionId,
        status: "ACTIVE",
        scopeType: input.scopeType ?? null,
        scopeId: input.scopeId ?? null,
      },
    });
  if (existingAssignment) return existingAssignment;
  const profileIsNonTeaching = profile.responsibilities.some(
    (item) => item.responsibility.code !== "DOCENTE",
  );
  if (profileIsNonTeaching) {
    const existingNonTeaching =
      await prisma.userSecurityProfileAssignment.count({
        where: {
          userId: input.userId,
          institutionId: input.institutionId,
          status: "ACTIVE",
          profileId: { not: profile.id },
          profile: {
            status: "ACTIVE",
            responsibilities: {
              some: { responsibility: { code: { not: "DOCENTE" } } },
            },
          },
        },
      });
    if (existingNonTeaching > 0)
      throw new Error(
        "El usuario ya tiene otro perfil institucional no docente activo en esta IES. Revoca ese perfil antes de asignar uno nuevo.",
      );
  }
  const assignment = await prisma.userSecurityProfileAssignment.create({
    data: {
      userId: input.userId,
      profileId: profile.id,
      institutionId: input.institutionId,
      scopeType: input.scopeType,
      scopeId: input.scopeId ?? null,
      startsAt: input.startsAt ?? new Date(),
      endsAt: input.endsAt ?? null,
      assignedById: input.actorId,
    },
  });
  await prisma.auditEvent.create({
    data: {
      actorId: input.actorId,
      institutionId: input.institutionId,
      action: "SECURITY_PROFILE_ASSIGNED",
      resourceType: "UserSecurityProfileAssignment",
      resourceId: String(assignment.id),
      result: "SUCCESS",
      changes: {
        userId: input.userId,
        profileId: input.profileId,
        scopeType: input.scopeType ?? null,
        scopeId: input.scopeId ?? null,
      },
    },
  });
  return assignment;
}

export async function syncSecurityProfiles(input: {
  actorId: number;
  userId: number;
  institutionId: number;
  profileIds: number[];
}) {
  if (input.actorId === input.userId)
    throw new Error(
      "No puedes modificar tus propios perfiles desde esta vista.",
    );
  await authorizeInstitutionalAction(
    input.actorId,
    "security.profiles.manage",
    { institutionId: input.institutionId },
  );
  const [membership, profiles, current] = await Promise.all([
    prisma.userInstitution.findFirst({
      where: {
        userId: input.userId,
        institutionId: input.institutionId,
        isActive: true,
        isArchived: false,
      },
      select: { id: true },
    }),
    prisma.securityProfile.findMany({
      where: {
        id: { in: input.profileIds },
        type: "INSTITUTIONAL",
        status: "ACTIVE",
        OR: [{ institutionId: input.institutionId }, { institutionId: null }],
      },
      select: {
        id: true,
        responsibilities: {
          select: { responsibility: { select: { code: true } } },
        },
      },
    }),
    prisma.userSecurityProfileAssignment.findMany({
      where: {
        userId: input.userId,
        institutionId: input.institutionId,
        status: "ACTIVE",
      },
      select: { id: true, profileId: true },
    }),
  ]);
  if (!membership || profiles.length !== new Set(input.profileIds).size)
    throw new Error(
      "El usuario o alguno de los perfiles no pertenece a la IES seleccionada.",
    );
  if (
    profiles.filter((profile) =>
      profile.responsibilities.some(
        (item) => item.responsibility.code !== "DOCENTE",
      ),
    ).length > 1
  )
    throw new Error(
      "El usuario ya tiene otro perfil institucional no docente activo en esta IES. Revoca ese perfil antes de asignar uno nuevo.",
    );
  const selected = new Set(profiles.map((profile) => profile.id));
  const currentByProfile = new Map(
    current.map((assignment) => [assignment.profileId, assignment.id]),
  );
  const created: number[] = [];
  await prisma.$transaction(
    async (tx) => {
      for (const profile of profiles) {
        if (currentByProfile.has(profile.id)) continue;
        const assignment = await tx.userSecurityProfileAssignment.create({
          data: {
            userId: input.userId,
            profileId: profile.id,
            institutionId: input.institutionId,
            scopeType: "INSTITUTION",
            assignedById: input.actorId,
          },
        });
        created.push(assignment.id);
      }
      for (const assignment of current) {
        if (selected.has(assignment.profileId)) continue;
        await tx.userSecurityProfileAssignment.update({
          where: { id: assignment.id },
          data: { status: "REVOKED" },
        });
      }
    },
    { isolationLevel: "Serializable" },
  );
  await prisma.auditEvent.create({
    data: {
      actorId: input.actorId,
      institutionId: input.institutionId,
      action: "SECURITY_PROFILES_SYNCED",
      resourceType: "UserSecurityProfileAssignment",
      resourceId: String(input.userId),
      result: "SUCCESS",
      changes: {
        userId: input.userId,
        profileIds: [...selected],
        revokedAssignmentIds: current
          .filter((assignment) => !selected.has(assignment.profileId))
          .map((assignment) => assignment.id),
        createdAssignmentIds: created,
      },
    },
  });
}

export async function revokeSecurityProfile(input: {
  actorId: number;
  assignmentId: number;
}) {
  const current = await prisma.userSecurityProfileAssignment.findUnique({
    where: { id: input.assignmentId },
    select: { id: true, institutionId: true, profileId: true },
  });
  if (!current?.institutionId)
    throw new Error("La asignación no tiene una IES institucional.");
  await authorizeInstitutionalAction(
    input.actorId,
    "security.profiles.manage",
    { institutionId: current.institutionId },
  );
  const assignment = await prisma.userSecurityProfileAssignment.update({
    where: { id: input.assignmentId },
    data: { status: "REVOKED" as ResponsibilityAssignmentStatus },
  });
  await prisma.auditEvent.create({
    data: {
      actorId: input.actorId,
      institutionId: current.institutionId,
      action: "SECURITY_PROFILE_REVOKED",
      resourceType: "UserSecurityProfileAssignment",
      resourceId: String(assignment.id),
      result: "SUCCESS",
      changes: { profileId: current.profileId },
    },
  });
  return assignment;
}

export async function updateSecurityProfileStatus(input: {
  actorId: number;
  profileId: number;
  institutionId: number;
  status: SecurityProfileStatus;
}) {
  await authorizeInstitutionalAction(
    input.actorId,
    "security.profiles.manage",
    { institutionId: input.institutionId },
  );
  const profile = await prisma.securityProfile.updateMany({
    where: { id: input.profileId, type: "INSTITUTIONAL", OR: [{ institutionId: input.institutionId }, { institutionId: null }] },
    data: { status: input.status },
  });
  if (!profile.count)
    throw new Error("El perfil no pertenece a la IES seleccionada.");
  await prisma.auditEvent.create({
    data: {
      actorId: input.actorId,
      institutionId: input.institutionId,
      action: "SECURITY_PROFILE_UPDATED",
      resourceType: "SecurityProfile",
      resourceId: String(input.profileId),
      result: "SUCCESS",
      changes: { status: input.status },
    },
  });
  return profile;
}
