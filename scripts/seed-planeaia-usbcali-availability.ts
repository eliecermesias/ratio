import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.ts";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL no está configurada");

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const institutionId = 685;
const timeZone = "America/Bogota";
const excludedTeacherName = "Docente 2 USB Cali";
const excludedTeacherEmail = "test.docente2.usbcali@usbcali.edu.co";

type DedicationType = "TC" | "MT" | "HC";
type Slot = { dayOfWeek: number; startMinute: number; endMinute: number };

function slotsFor(dedicationType: DedicationType): Slot[] {
  if (dedicationType === "TC") {
    return [
      1, 2, 3, 4, 5,
    ].flatMap((dayOfWeek) => [
      { dayOfWeek, startMinute: 360, endMinute: 780 },
      { dayOfWeek, startMinute: 780, endMinute: 1080 },
      { dayOfWeek, startMinute: 1080, endMinute: 1320 },
    ]).concat({ dayOfWeek: 6, startMinute: 360, endMinute: 780 });
  }
  if (dedicationType === "MT") {
    return [1, 2, 3, 4, 5].map((dayOfWeek) => ({
      dayOfWeek,
      startMinute: 480,
      endMinute: 720,
    }));
  }
  return [1, 3, 5].map((dayOfWeek) => ({
    dayOfWeek,
    startMinute: 1080,
    endMinute: 1320,
  }));
}

try {
  const [institution, period, operator, profileTeachers] = await Promise.all([
    prisma.institution.findUnique({
      where: { id: institutionId },
      select: { id: true, officialName: true },
    }),
    prisma.academicPeriod.findFirst({
      where: { institutionId, status: { not: "ARCHIVED" } },
      orderBy: [{ isCurrent: "desc" }, { startsAt: "desc" }],
      select: { id: true, code: true, name: true, startsAt: true, endsAt: true },
    }),
    prisma.user.findFirst({
      where: { globalRoles: { some: { role: { code: "SUPERADMIN" } } } },
      select: { id: true },
      orderBy: { id: "asc" },
    }),
    prisma.userSecurityProfileAssignment.findMany({
      where: {
        institutionId,
        status: "ACTIVE",
        profile: { code: "DOCENTE", type: "INSTITUTIONAL", status: "ACTIVE" },
        user: {
          institutionMemberships: {
            some: {
              institutionId,
              role: "DOCENTE",
              isActive: true,
              isArchived: false,
            },
          },
        },
      },
      select: {
        userId: true,
        user: { select: { name: true, email: true } },
      },
      orderBy: { userId: "asc" },
    }),
  ]);

  if (!institution) throw new Error("La USB Cali (id 685) no está disponible.");
  if (!period) throw new Error("La USB Cali no tiene un período académico activo o planificado.");
  if (!operator) throw new Error("No existe un usuario SUPERADMIN para registrar las disponibilidades.");

  const excludedTeacher = profileTeachers.find(
    ({ user }) =>
      user.name === excludedTeacherName || user.email === excludedTeacherEmail,
  );
  if (!excludedTeacher)
    throw new Error(`No se encontró ${excludedTeacherName} con perfil DOCENTE activo.`);

  const teachers = profileTeachers
    .filter(
      ({ user }) =>
        user.name !== excludedTeacherName &&
        user.email !== excludedTeacherEmail &&
        user.email?.endsWith("@usbcali.edu.co"),
    )
    .map(({ userId, user }) => ({
      id: userId,
      name: user.name ?? `Docente ${userId}`,
      email: user.email,
    }));

  if (!teachers.length) throw new Error("No se encontraron docentes DOCENTE activos de la USB Cali.");

  const groups: Record<DedicationType, typeof teachers> = {
    TC: teachers.slice(0, Math.ceil(teachers.length / 3)),
    MT: teachers.slice(
      Math.ceil(teachers.length / 3),
      Math.ceil((teachers.length * 2) / 3),
    ),
    HC: teachers.slice(Math.ceil((teachers.length * 2) / 3)),
  };
  const plan = (Object.entries(groups) as [DedicationType, typeof teachers][]).flatMap(
    ([dedicationType, groupedTeachers]) =>
      groupedTeachers.flatMap((teacher) =>
        slotsFor(dedicationType).map((slot) => ({
          institutionId,
          teacherId: teacher.id,
          academicPeriodId: period.id,
          dayOfWeek: slot.dayOfWeek,
          startMinute: slot.startMinute,
          endMinute: slot.endMinute,
          startsOn: period.startsAt,
          endsOn: period.endsAt,
          timeZone,
          dedicationType,
          createdById: operator.id,
        })),
      ),
  );
  const teacherIds = teachers.map(({ id }) => id);
  const [schedulesForExcludedTeacher, assignmentsForExcludedTeacher] =
    await Promise.all([
      prisma.planeaIASchedule.count({
        where: { institutionId, teacherId: excludedTeacher.userId },
      }),
      prisma.teachingAssignment.count({
        where: { institutionId, userId: excludedTeacher.userId },
      }),
    ]);
  if (schedulesForExcludedTeacher || assignmentsForExcludedTeacher) {
    throw new Error(
      `${excludedTeacherName} ya tiene ${schedulesForExcludedTeacher} sesiones PlaneaIA y ${assignmentsForExcludedTeacher} asignaciones docentes; no se modificó ninguna disponibilidad.`,
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.planeaIATeacherAvailabilityRule.deleteMany({
      where: { institutionId, academicPeriodId: period.id, teacherId: { in: teacherIds } },
    });
    await tx.planeaIATeacherAvailabilityRule.createMany({ data: plan });
    await tx.auditEvent.create({
      data: {
        actorId: operator.id,
        institutionId,
        action: "PLANEAIA_TEST_AVAILABILITY_SEEDED",
        resourceType: "PlaneaIATeacherAvailabilityRule",
        resourceId: `bulk-${period.id}`,
        result: "SUCCESS",
        changes: {
          academicPeriodId: period.id,
          period: period.code,
          teacherCount: teachers.length,
          distribution: {
            TC: groups.TC.length,
            MT: groups.MT.length,
            HC: groups.HC.length,
          },
          excluded: excludedTeacherName,
        },
      },
    });
  });

  console.info(
    JSON.stringify(
      {
        institution: institution.officialName,
        period: { id: period.id, code: period.code, name: period.name },
        createdRules: plan.length,
        teachers: teachers.map((teacher) => teacher.name),
        distribution: {
          TC: groups.TC.length,
          MT: groups.MT.length,
          HC: groups.HC.length,
        },
        excluded: excludedTeacherName,
        excludedTeacherHasNoPlaneaIAOrTeachingAssignments: true,
      },
      null,
      2,
    ),
  );
} finally {
  await prisma.$disconnect();
}
