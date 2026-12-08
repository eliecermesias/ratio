import { prisma } from "@/lib/prisma";
import type { TeachingAssignmentStatus } from "@/generated/prisma/client";
import { authorizeInstitutionalAction } from "@/lib/institutional-authorization";

export async function createTeachingAssignment(input: {
  actorId: number;
  userId: number;
  institutionId: number;
  programId: number;
  courseId: number;
  academicPeriodId: number;
  groupCode?: string | null;
  startsAt: Date;
  endsAt?: Date | null;
}) {
  await authorizeInstitutionalAction(input.actorId, "teaching.assign", { institutionId: input.institutionId, programId: input.programId, courseId: input.courseId });
  const [program, course, period, membership, link] = await Promise.all([
    prisma.academicProgramCatalogEntry.findFirst({ where: { id: input.programId, institutionId: input.institutionId, isEnabled: true, officialStatus: "ACTIVE" }, select: { id: true } }),
    prisma.academicCourseCatalog.findFirst({ where: { id: input.courseId, institutionId: input.institutionId, isEnabled: true }, select: { id: true } }),
    prisma.academicPeriod.findFirst({ where: { id: input.academicPeriodId, institutionId: input.institutionId, status: { not: "ARCHIVED" } }, select: { id: true } }),
    prisma.userInstitution.findFirst({ where: { userId: input.userId, institutionId: input.institutionId, isActive: true, isArchived: false }, select: { id: true } }),
    prisma.programCourseCatalogLink.findFirst({ where: { programId: input.programId, courseId: input.courseId }, select: { id: true } }),
  ]);
  if (!program || !course || !period || !membership || !link) throw new Error("La asignación docente combina recursos institucionales inválidos.");
  const assignment = await prisma.teachingAssignment.create({ data: { userId: input.userId, institutionId: input.institutionId, programId: input.programId, courseId: input.courseId, academicPeriodId: input.academicPeriodId, groupCode: input.groupCode?.trim() || null, startsAt: input.startsAt, endsAt: input.endsAt ?? null, assignedById: input.actorId } });
  await prisma.auditEvent.create({ data: { actorId: input.actorId, institutionId: input.institutionId, action: "TEACHING_ASSIGNMENT_CREATED", resourceType: "TeachingAssignment", resourceId: String(assignment.id), result: "SUCCESS", changes: { userId: input.userId, programId: input.programId, courseId: input.courseId, academicPeriodId: input.academicPeriodId, groupCode: input.groupCode ?? null } } });
  return assignment;
}

export async function updateTeachingAssignment(input: { actorId: number; assignmentId: number; status?: TeachingAssignmentStatus; endsAt?: Date | null }) {
  const current = await prisma.teachingAssignment.findUnique({ where: { id: input.assignmentId }, select: { id: true, institutionId: true, programId: true, courseId: true } });
  if (!current) throw new Error("La asignación docente no existe.");
  await authorizeInstitutionalAction(input.actorId, "teaching.assign", { institutionId: current.institutionId, programId: current.programId, courseId: current.courseId });
  const assignment = await prisma.teachingAssignment.update({ where: { id: input.assignmentId }, data: { status: input.status, endsAt: input.endsAt } });
  await prisma.auditEvent.create({ data: { actorId: input.actorId, institutionId: current.institutionId, action: "TEACHING_ASSIGNMENT_UPDATED", resourceType: "TeachingAssignment", resourceId: String(assignment.id), result: "SUCCESS", changes: { status: input.status ?? null, endsAt: input.endsAt ?? null } } });
  return assignment;
}

export async function getActiveTeachingAssignments(userId: number, institutionId: number, programId: number, courseId: number, now = new Date()) {
  return prisma.teachingAssignment.findMany({ where: { userId, institutionId, programId, courseId, status: "ACTIVE", startsAt: { lte: now }, OR: [{ endsAt: null }, { endsAt: { gte: now } }] }, orderBy: { startsAt: "desc" } });
}
