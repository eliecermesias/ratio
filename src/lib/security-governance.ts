import type {
  ResponsibilityAssignmentStatus,
  ResponsibilityScopeType,
  SecurityProfileStatus,
  SecurityProfileType,
} from "@/generated/prisma/client";
import { authorizeInstitutionalAction } from "@/lib/institutional-authorization";
import { prisma } from "@/lib/prisma";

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
        profile: { status: "ACTIVE" },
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
      institutionId: input.institutionId,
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
        "Cada usuario puede tener como máximo un perfil no docente activo en la IES.",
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
      "Cada usuario puede tener como máximo un perfil no docente activo en la IES.",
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
    where: { id: input.profileId, institutionId: input.institutionId },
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
