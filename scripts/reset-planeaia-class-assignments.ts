import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.ts";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL no está configurada");

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});
const institutionId = 685;

try {
  const [operator, schedulesBefore, occurrencesBefore, assignmentsBefore] =
    await Promise.all([
      prisma.user.findFirst({
        where: { globalRoles: { some: { role: { code: "SUPERADMIN" } } } },
        select: { id: true },
        orderBy: { id: "asc" },
      }),
      prisma.planeaIASchedule.count({ where: { institutionId } }),
      prisma.planeaIAScheduleOccurrence.count({ where: { institutionId } }),
      prisma.teachingAssignment.count({ where: { institutionId } }),
    ]);

  if (!operator) throw new Error("No existe un usuario SUPERADMIN para registrar la operación.");

  await prisma.$transaction(async (tx) => {
    await tx.planeaIAScheduleOccurrence.deleteMany({ where: { institutionId } });
    await tx.planeaIASchedule.deleteMany({ where: { institutionId } });
    await tx.auditEvent.create({
      data: {
        actorId: operator.id,
        institutionId,
        action: "PLANEAIA_CLASS_ASSIGNMENTS_RESET",
        resourceType: "PlaneaIASchedule",
        resourceId: `bulk-${institutionId}`,
        result: "SUCCESS",
        changes: {
          schedulesDeleted: schedulesBefore,
          occurrencesDeleted: occurrencesBefore,
          teachingAssignmentsFound: assignmentsBefore,
          sequencesReset: [
            "planeaia_schedules_Id_seq",
            "planeaia_schedule_occurrences_Id_seq",
          ],
        },
      },
    });
    await tx.$executeRawUnsafe(`
      SELECT setval(
        pg_get_serial_sequence('"planeaia_schedules"', 'Id'),
        COALESCE((SELECT MAX("Id") FROM "planeaia_schedules"), 1),
        (SELECT COUNT(*) > 0 FROM "planeaia_schedules")
      )
    `);
    await tx.$executeRawUnsafe(`
      SELECT setval(
        pg_get_serial_sequence('"planeaia_schedule_occurrences"', 'Id'),
        COALESCE((SELECT MAX("Id") FROM "planeaia_schedule_occurrences"), 1),
        (SELECT COUNT(*) > 0 FROM "planeaia_schedule_occurrences")
      )
    `);
  });

  const [schedulesAfter, occurrencesAfter, assignmentsAfter] = await Promise.all([
    prisma.planeaIASchedule.count({ where: { institutionId } }),
    prisma.planeaIAScheduleOccurrence.count({ where: { institutionId } }),
    prisma.teachingAssignment.count({ where: { institutionId } }),
  ]);
  console.info(
    JSON.stringify(
      {
        institutionId,
        deleted: {
          planeaIASchedules: schedulesBefore,
          planeaIAScheduleOccurrences: occurrencesBefore,
          teachingAssignments: assignmentsBefore,
        },
        remaining: {
          planeaIASchedules: schedulesAfter,
          planeaIAScheduleOccurrences: occurrencesAfter,
          teachingAssignments: assignmentsAfter,
        },
        sequencesReset: true,
      },
      null,
      2,
    ),
  );
} finally {
  await prisma.$disconnect();
}
