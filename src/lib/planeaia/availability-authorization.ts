import { isPlatformOperator } from "../catalog/access.ts";
import {
  authorizeInstitutionalAction,
  resolveInstitutionalContext,
} from "../institutional-authorization.ts";
import { prisma } from "../prisma.ts";

const availabilityResponsibilityCodes = [
  "DIRECTOR_PROGRAMA",
  "DECANO",
] as const;

async function getAvailabilityResponsibilityScopes(
  actorId: number,
  institutionId: number,
) {
  const [direct, profiles] = await Promise.all([
    prisma.responsibilityAssignment.findMany({
      where: {
        userId: actorId,
        institutionId,
        status: "ACTIVE",
        responsibility: {
          isActive: true,
          code: { in: [...availabilityResponsibilityCodes] },
        },
      },
      select: {
        scopeType: true,
        scopeId: true,
        responsibility: { select: { code: true } },
      },
    }),
    prisma.userSecurityProfileAssignment.findMany({
      where: {
        userId: actorId,
        institutionId,
        status: "ACTIVE",
        profile: {
          type: "INSTITUTIONAL",
          status: "ACTIVE",
          responsibilities: {
            some: {
              responsibility: {
                isActive: true,
                code: { in: [...availabilityResponsibilityCodes] },
              },
            },
          },
        },
      },
      select: {
        scopeType: true,
        scopeId: true,
        profile: {
          select: {
            responsibilities: {
              where: {
                responsibility: {
                  isActive: true,
                  code: { in: [...availabilityResponsibilityCodes] },
                },
              },
              select: { responsibility: { select: { code: true } } },
            },
          },
        },
      },
    }),
  ]);
  return [
    ...direct.map((assignment) => ({
      code: assignment.responsibility.code,
      scopeType: assignment.scopeType,
      scopeId: assignment.scopeId,
    })),
    ...profiles.flatMap((assignment) =>
      assignment.profile.responsibilities.map(({ responsibility }) => ({
        code: responsibility.code,
        scopeType: assignment.scopeType ?? "INSTITUTION",
        scopeId: assignment.scopeId,
      })),
    ),
  ];
}

async function findAvailabilityTeacher(userId: number, institutionId: number) {
  const now = new Date();
  return prisma.userInstitution.findFirst({
    where: {
      userId,
      institutionId,
      role: "DOCENTE",
      isActive: true,
      isArchived: false,
      startsAt: { lte: now },
      OR: [{ endsAt: null }, { endsAt: { gte: now } }],
    },
    select: {
      id: true,
      user: { select: { name: true, email: true } },
      programs: {
        where: {
          isActive: true,
          isArchived: false,
          disabledByInstitution: false,
          OR: [{ endsAt: null }, { endsAt: { gte: now } }],
        },
        select: { programId: true, program: { select: { facultyId: true } } },
      },
    },
  });
}

export async function authorizePlaneaIAAvailabilityManagement(input: {
  actorId: number;
  institutionId: number;
  teacherId: number;
  academicPeriodId: number;
}) {
  await resolveInstitutionalContext(input.actorId, input.institutionId);
  const teacher = await findAvailabilityTeacher(
    input.teacherId,
    input.institutionId,
  );
  if (!teacher)
    throw new Error(
      "El usuario no tiene una afiliación docente activa en la IES seleccionada.",
    );
  const isSelf = input.actorId === input.teacherId;
  if (isSelf) return { teacher, isSelf: true, canManageAnyTeacher: false };
  if (await isPlatformOperator(input.actorId))
    return { teacher, isSelf: false, canManageAnyTeacher: true };

  const roles = await getAvailabilityResponsibilityScopes(
    input.actorId,
    input.institutionId,
  );
  const directorProgramIds = roles
    .filter(
      (role) =>
        role.code === "DIRECTOR_PROGRAMA" &&
        role.scopeType === "PROGRAM" &&
        role.scopeId,
    )
    .map((role) => role.scopeId!);
  const deanFacultyIds = roles
    .filter(
      (role) =>
        role.code === "DECANO" && role.scopeType === "FACULTY" && role.scopeId,
    )
    .map((role) => role.scopeId!);
  const institutionWideDean = roles.some(
    (role) => role.code === "DECANO" && role.scopeType === "INSTITUTION",
  );
  const matchingProgram = teacher.programs.find(
    (program) =>
      directorProgramIds.includes(program.programId) ||
      (program.program.facultyId !== null &&
        deanFacultyIds.includes(program.program.facultyId)),
  );
  const allowed = Boolean(matchingProgram) || institutionWideDean;
  if (!allowed)
    throw new Error(
      "Solo superadmin, dirección de programa o decanatura pueden gestionar disponibilidad de otro docente dentro de su alcance.",
    );

  await authorizeInstitutionalAction(input.actorId, "curricular.read", {
    institutionId: input.institutionId,
    programId: matchingProgram?.programId,
    facultyId: matchingProgram?.program.facultyId,
  });
  return { teacher, isSelf: false, canManageAnyTeacher: true };
}

export async function listPlaneaIAAvailabilityAudience(input: {
  actorId: number;
  institutionId: number;
  academicPeriodId: number;
}) {
  await resolveInstitutionalContext(input.actorId, input.institutionId);
  const platformOperator = await isPlatformOperator(input.actorId);
  const roles = platformOperator
    ? []
    : await getAvailabilityResponsibilityScopes(
        input.actorId,
        input.institutionId,
      );
  const programIds = roles
    .filter(
      (role) =>
        role.code === "DIRECTOR_PROGRAMA" &&
        role.scopeType === "PROGRAM" &&
        role.scopeId,
    )
    .map((role) => role.scopeId!);
  const facultyIds = roles
    .filter(
      (role) =>
        role.code === "DECANO" && role.scopeType === "FACULTY" && role.scopeId,
    )
    .map((role) => role.scopeId!);
  const institutionWideDean = roles.some(
    (role) => role.code === "DECANO" && role.scopeType === "INSTITUTION",
  );
  const canManageAnyTeacher =
    platformOperator ||
    Boolean(programIds.length || facultyIds.length || institutionWideDean);
  const now = new Date();
  const audienceScope = canManageAnyTeacher
    ? platformOperator || institutionWideDean
      ? {}
      : {
          programs: {
            some: {
              isActive: true,
              isArchived: false,
              disabledByInstitution: false,
              OR: [
                { programId: { in: programIds.length ? programIds : [-1] } },
                ...(facultyIds.length
                  ? [{ program: { facultyId: { in: facultyIds } } }]
                  : []),
              ],
            },
          },
        }
    : { userId: input.actorId };
  const audience = await prisma.userInstitution.findMany({
    where: {
      institutionId: input.institutionId,
      role: "DOCENTE",
      isActive: true,
      isArchived: false,
      startsAt: { lte: now },
      OR: [{ endsAt: null }, { endsAt: { gte: now } }],
      ...audienceScope,
    },
    select: {
      userId: true,
      user: {
        select: {
          name: true,
          email: true,
          profile: { select: { documentNumber: true } },
        },
      },
    },
    orderBy: { userId: "asc" },
  });
  return {
    canManageAnyTeacher,
    teacherIds: audience.map((teacher) => teacher.userId),
    teachers: audience.map((teacher) => ({
      id: teacher.userId,
      label:
        teacher.user.name ?? teacher.user.email ?? `Docente ${teacher.userId}`,
      identification: teacher.user.profile?.documentNumber ?? "No registrada",
      email: teacher.user.email ?? "Sin correo",
    })),
  };
}
