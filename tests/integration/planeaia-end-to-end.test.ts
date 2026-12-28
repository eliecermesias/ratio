import "dotenv/config";
import assert from "node:assert/strict";
import test, { after } from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client.ts";
import { findCompatibleScheduleSlots, previewWeeklySchedule } from "../../src/lib/planeaia/scheduling-policy.ts";
import {
  createPlaneaIASessionPlan,
  getPublishedPlaneaIAAgenda,
} from "../../src/lib/planeaia/agenda-service.ts";
import {
  createPlaneaIADocument,
  createPlaneaIAResourceRequest,
  transitionPlaneaIAResourceRequest,
} from "../../src/lib/planeaia/service.ts";
import { getPlaneaIAResourceDocumentSource } from "../../src/lib/planeaia/document-service.ts";
import { savePlaneaIAMaterialSuggestions } from "../../src/lib/planeaia/materials-service.ts";
import { listPlaneaIAResourceAvailability } from "../../src/lib/planeaia/resource-service.ts";
import { generatePlaneaIASessionPlanProposal } from "../../src/lib/planeaia/session-plan-service.ts";

const connectionString = process.env.DATABASE_URL;
const prisma = connectionString
  ? new PrismaClient({ adapter: new PrismaPg({ connectionString }) })
  : undefined;

type Fixture = {
  institutionA: { id: number };
  institutionB: { id: number };
  teacher: { id: number };
  director: { id: number };
  program: { id: number };
  course: { id: number };
  period: { id: number };
  map: { id: number };
  definition: { id: number };
  resource: { id: number };
  space: { id: number };
  teachingAssignment: { id: number };
  responsibilityAssignment: { id: number };
  userIds: number[];
};

function db() {
  assert.ok(prisma, "DATABASE_URL es requerido para las pruebas de integración de PlaneaIA");
  return prisma;
}

async function createFixture(): Promise<Fixture> {
  const client = db();
  const suffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  const teacher = await client.user.create({
    data: { name: "Docente de integración", email: `planeaia-teacher-${suffix}@example.test` },
  });
  const director = await client.user.create({
    data: { name: "Director de integración", email: `planeaia-director-${suffix}@example.test` },
  });
  const institutionA = await client.institution.create({
    data: {
      sniesCode: `PA${suffix}`.slice(0, 20),
      officialName: "IES PlaneaIA A",
      normalizedName: "ies planeaia a",
      campusType: "PRINCIPAL",
      sector: "PRIVADO",
      academicCharacter: "UNIVERSIDAD",
      legalNature: "Prueba de integración",
      officialStatus: "ACTIVE",
      departmentName: "Valle del Cauca",
      municipalityName: "Cali",
      sourceKind: "MANUAL_VERIFIED",
    },
  });
  const institutionB = await client.institution.create({
    data: {
      sniesCode: `PB${suffix}`.slice(0, 20),
      officialName: "IES PlaneaIA B",
      normalizedName: "ies planeaia b",
      campusType: "PRINCIPAL",
      sector: "PRIVADO",
      academicCharacter: "UNIVERSIDAD",
      legalNature: "Prueba de aislamiento",
      officialStatus: "ACTIVE",
      departmentName: "Antioquia",
      municipalityName: "Medellín",
      sourceKind: "MANUAL_VERIFIED",
    },
  });
  await client.userInstitution.createMany({
    data: [
      { userId: teacher.id, institutionId: institutionA.id },
      { userId: director.id, institutionId: institutionA.id },
    ],
  });
  await client.userActiveContext.createMany({
    data: [
      { userId: teacher.id, activeInstitutionId: institutionA.id },
      { userId: director.id, activeInstitutionId: institutionA.id },
    ],
  });
  const program = await client.academicProgramCatalogEntry.create({
    data: {
      institutionId: institutionA.id,
      sniesCode: `PR${suffix}`.slice(0, 12),
      officialName: "Ingeniería de Sistemas - Integración",
      normalizedName: "ingenieria de sistemas integracion",
      officialStatus: "ACTIVE",
      academicLevel: "PREGRADO",
      educationLevel: "UNIVERSITARIO",
      modality: "PRESENCIAL",
      sourceKind: "MANUAL_VERIFIED",
    },
  });
  const course = await client.academicCourseCatalog.create({
    data: {
      institutionId: institutionA.id,
      code: `CUR-${suffix}`,
      name: "Planeación de software",
      credits: 3,
    },
  });
  const period = await client.academicPeriod.create({
    data: {
      institutionId: institutionA.id,
      code: `2027-${suffix}`.slice(0, 20),
      name: "Período de integración",
      startsAt: new Date("2027-01-01T00:00:00.000Z"),
      endsAt: new Date("2027-06-30T00:00:00.000Z"),
      status: "OPEN",
    },
  });
  const map = await client.curriculumMap.create({
    data: {
      institutionId: institutionA.id,
      programId: program.id,
      createdById: director.id,
      status: "CURRENT",
      terms: { create: [{ number: 1, label: "Semestre 1" }] },
    },
    include: { terms: true },
  });
  await client.curriculumMapCourse.create({
    data: { mapId: map.id, termId: map.terms[0]!.id, courseId: course.id },
  });
  const document = await client.courseCurricularDocument.create({
    data: {
      institutionId: institutionA.id,
      programId: program.id,
      mapId: map.id,
      courseId: course.id,
      academicPeriod: "2027-1",
      label: "Programa analítico de integración",
      status: "CURRENT",
      createdById: director.id,
    },
  });
  const definition = await client.syllabiaCourseDefinition.create({
    data: {
      institutionId: institutionA.id,
      programId: program.id,
      courseId: course.id,
      sourceMapId: map.id,
      sourceDocumentId: document.id,
      sourceMapVersion: map.version,
      sourceDocumentVersion: document.version,
      sourceFingerprint: `fingerprint-${suffix}`,
      content: {
        agenda: [
          {
            id: "agenda-integracion-1",
            week: "Semana 1",
            classSession: "Semana 1",
            contents: "Calidad y buenas prácticas",
            learningOutcomes: ["RA1"],
            activities: ["Análisis guiado de código"],
            resources: ["Python Docs"],
            objectiveCodes: ["5.2.1"],
            relationKeys: ["C7/RA1"],
          },
        ],
      },
      entryProfile: {},
      exitProfile: {},
      masteryCriteria: {},
      status: "PUBLISHED",
      createdById: director.id,
    },
  });
  const teachingAssignment = await client.teachingAssignment.create({
    data: {
      userId: teacher.id,
      institutionId: institutionA.id,
      programId: program.id,
      courseId: course.id,
      groupCode: "A",
      academicPeriodId: period.id,
      startsAt: new Date("2026-01-01T00:00:00.000Z"),
      endsAt: new Date("2027-12-31T23:59:59.000Z"),
      assignedById: director.id,
    },
  });
  const permissionAssign = await client.permission.upsert({
    where: { code: "teaching.assign" },
    create: { code: "teaching.assign", description: "Asignar horarios" },
    update: {},
  });
  const permissionReview = await client.permission.upsert({
    where: { code: "curricular.review" },
    create: { code: "curricular.review", description: "Revisar solicitudes" },
    update: {},
  });
  const permissionRead = await client.permission.upsert({
    where: { code: "curricular.read" },
    create: { code: "curricular.read", description: "Consultar información académica" },
    update: {},
  });
  const responsibility = await client.institutionalResponsibility.upsert({
    where: { code: "DIRECTOR_PROGRAMA" },
    create: { code: "DIRECTOR_PROGRAMA", name: "Director de programa", description: "Responsable de programa" },
    update: {},
  });
  await client.responsibilityPermission.upsert({
    where: { responsibilityId_permissionId: { responsibilityId: responsibility.id, permissionId: permissionAssign.id } },
    create: { responsibilityId: responsibility.id, permissionId: permissionAssign.id },
    update: {},
  });
  await client.responsibilityPermission.upsert({
    where: { responsibilityId_permissionId: { responsibilityId: responsibility.id, permissionId: permissionReview.id } },
    create: { responsibilityId: responsibility.id, permissionId: permissionReview.id },
    update: {},
  });
  await client.responsibilityPermission.upsert({
    where: { responsibilityId_permissionId: { responsibilityId: responsibility.id, permissionId: permissionRead.id } },
    create: { responsibilityId: responsibility.id, permissionId: permissionRead.id },
    update: {},
  });
  const responsibilityAssignment = await client.responsibilityAssignment.create({
    data: {
      userId: director.id,
      institutionId: institutionA.id,
      responsibilityId: responsibility.id,
      scopeType: "PROGRAM",
      scopeId: program.id,
      assignedById: director.id,
    },
  });
  await client.responsibilityAssignment.create({
    data: {
      userId: director.id,
      institutionId: institutionA.id,
      responsibilityId: responsibility.id,
      scopeType: "INSTITUTION",
      scopeId: null,
      assignedById: director.id,
    },
  });
  const resource = await client.planeaIAResourceItem.create({
    data: {
      institutionId: institutionA.id,
      name: "Kit de pruebas",
      category: "SOFTWARE",
      unit: "licencia",
      quantityAvailable: 10,
    },
  });
  const space = await client.planeaIASpace.create({
    data: {
      institutionId: institutionA.id,
      code: `LAB-${suffix}`,
      name: "Laboratorio de integración",
      type: "LABORATORY",
      capacity: 30,
      createdById: director.id,
    },
  });
  return {
    institutionA,
    institutionB,
    teacher,
    director,
    program,
    course,
    period,
    map,
    definition,
    resource,
    space,
    teachingAssignment,
    responsibilityAssignment,
    userIds: [teacher.id, director.id],
  };
}

async function cleanupFixture(fixture: Fixture) {
  const client = db();
  const institutionIds = [fixture.institutionA.id, fixture.institutionB.id];
  await client.auditEvent.deleteMany({ where: { institutionId: { in: institutionIds } } });
  await client.planeaIAGeneratedDocument.deleteMany({ where: { institutionId: fixture.institutionA.id } });
  await client.planeaIARequestRecipient.deleteMany({ where: { institutionId: fixture.institutionA.id } });
  await client.planeaIAResourceRequestReview.deleteMany({ where: { institutionId: fixture.institutionA.id } });
  await client.planeaIAResourceRequestItem.deleteMany({ where: { institutionId: fixture.institutionA.id } });
  await client.planeaIAResourceRequest.deleteMany({ where: { institutionId: fixture.institutionA.id } });
  await client.planeaIAMaterialSuggestion.deleteMany({ where: { institutionId: fixture.institutionA.id } });
  await client.planeaIASessionPlanAgendaSelection.deleteMany({ where: { institutionId: fixture.institutionA.id } });
  await client.planeaIASessionPlan.deleteMany({ where: { institutionId: fixture.institutionA.id } });
  await client.planeaIAScheduleOccurrence.deleteMany({ where: { institutionId: fixture.institutionA.id } });
  await client.planeaIASchedule.deleteMany({ where: { institutionId: fixture.institutionA.id } });
  await client.planeaIAAvailabilityException.deleteMany({ where: { institutionId: fixture.institutionA.id } });
  await client.planeaIATeacherAvailabilityRule.deleteMany({ where: { institutionId: fixture.institutionA.id } });
  await client.planeaIASpace.deleteMany({ where: { institutionId: fixture.institutionA.id } });
  await client.planeaIAResourceItem.deleteMany({ where: { institutionId: fixture.institutionA.id } });
  await client.teachingAssignment.deleteMany({ where: { institutionId: fixture.institutionA.id } });
  await client.responsibilityAssignment.deleteMany({ where: { institutionId: fixture.institutionA.id, userId: fixture.director.id } });
  await client.syllabiaCourseDefinition.deleteMany({ where: { id: fixture.definition.id } });
  await client.courseCurricularDocument.deleteMany({ where: { institutionId: fixture.institutionA.id } });
  await client.curriculumMapCourse.deleteMany({ where: { mapId: fixture.map.id } });
  await client.curriculumMapTerm.deleteMany({ where: { mapId: fixture.map.id } });
  await client.curriculumMap.deleteMany({ where: { id: fixture.map.id } });
  await client.academicCourseCatalog.deleteMany({ where: { id: fixture.course.id } });
  await client.academicPeriod.deleteMany({ where: { id: fixture.period.id } });
  await client.academicProgramCatalogEntry.deleteMany({ where: { id: fixture.program.id } });
  await client.userActiveContext.deleteMany({ where: { userId: { in: fixture.userIds } } });
  await client.userInstitution.deleteMany({ where: { userId: { in: fixture.userIds } } });
  await client.user.deleteMany({ where: { id: { in: fixture.userIds } } });
  await client.institution.deleteMany({ where: { id: { in: institutionIds } } });
}

test("PlaneaIA completa disponibilidad, horario, agenda, plan, recursos y documento", { skip: !prisma }, async (t) => {
  const fixture = await createFixture();
  t.after(() => cleanupFixture(fixture));

  const availabilityRule = await db().planeaIATeacherAvailabilityRule.create({
    data: {
      institutionId: fixture.institutionA.id,
      teacherId: fixture.teacher.id,
      academicPeriodId: fixture.period.id,
      dayOfWeek: 1,
      startMinute: 8 * 60,
      endMinute: 10 * 60,
      startsOn: new Date("2027-01-04T00:00:00.000Z"),
      endsOn: new Date("2027-01-25T00:00:00.000Z"),
      timeZone: "America/Bogota",
      dedicationType: "HC",
      createdById: fixture.teacher.id,
    },
  });
  assert.equal(availabilityRule.status, "ACTIVE");
  const candidates = findCompatibleScheduleSlots({
    teacherId: fixture.teacher.id,
    programId: fixture.program.id,
    courseId: fixture.course.id,
    spaceId: fixture.space.id,
    groupCode: "A",
    startDate: "2027-01-04",
    endDate: "2027-01-25",
    durationMinutes: 120,
    locationLabel: fixture.space.id.toString(),
    rules: [{ dayOfWeek: 1, startMinute: 8 * 60, endMinute: 10 * 60, startsOn: "2027-01-04", endsOn: "2027-01-25", timeZone: "America/Bogota" }],
  });
  assert.equal(candidates[0]?.occurrenceDate, "2027-01-04");
  const schedule = await db().planeaIASchedule.create({
    data: {
      institutionId: fixture.institutionA.id,
      programId: fixture.program.id,
      courseId: fixture.course.id,
      academicPeriodId: fixture.period.id,
      teachingAssignmentId: fixture.teachingAssignment.id,
      teacherId: fixture.teacher.id,
      groupCode: "A",
      dayOfWeek: 1,
      startMinute: 8 * 60,
      endMinute: 10 * 60,
      recurrenceStartsOn: new Date("2027-01-04T00:00:00.000Z"),
      recurrenceEndsOn: new Date("2027-01-25T00:00:00.000Z"),
      timeZone: "America/Bogota",
      modality: "PRESENCIAL",
      locationLabel: "Laboratorio de integración",
      spaceId: fixture.space.id,
      assignedById: fixture.director.id,
      occurrences: {
        create: previewWeeklySchedule({ dayOfWeek: 1, startMinute: 8 * 60, endMinute: 10 * 60, startsOn: "2027-01-04", endsOn: "2027-01-25", timeZone: "America/Bogota" }).map((occurrence) => ({
          institutionId: fixture.institutionA.id,
          occurrenceDate: new Date(`${occurrence.occurrenceDate}T00:00:00.000Z`),
          startsAt: new Date(`${occurrence.occurrenceDate}T08:00:00.000Z`),
          endsAt: new Date(`${occurrence.occurrenceDate}T10:00:00.000Z`),
        })),
      },
    },
  });
  assert.equal(schedule.status, "DRAFT");
  const published = await db().planeaIASchedule.update({ where: { id: schedule.id, status: "DRAFT" }, data: { status: "PUBLISHED", publishedAt: new Date() } });
  assert.equal(published.status, "PUBLISHED");
  assert.equal(await db().planeaIAScheduleOccurrence.count({ where: { scheduleId: schedule.id } }), 4);

  const agenda = await getPublishedPlaneaIAAgenda({ userId: fixture.teacher.id, institutionId: fixture.institutionA.id, programId: fixture.program.id, courseId: fixture.course.id, academicPeriodId: fixture.period.id });
  assert.equal(agenda.definitionStatus, "PUBLISHED");
  assert.equal(agenda.agenda.agenda.items[0]?.topic, "Calidad y buenas prácticas");
  const plan = await createPlaneaIASessionPlan({ userId: fixture.teacher.id, institutionId: fixture.institutionA.id, programId: fixture.program.id, courseId: fixture.course.id, academicPeriodId: fixture.period.id, sessionKey: `session-${Date.now()}`, groupCode: "A", sessionDate: new Date("2027-01-04T00:00:00.000Z"), durationMinutes: 120, selectedAgendaItemIds: ["agenda-integracion-1"], content: { objective: "Aplicar buenas prácticas", sequence: [{ activity: "Análisis guiado", minutes: 120 }], formativeAssessment: "Ticket de salida" } });
  assert.equal(plan.agendaSelections.length, 1);
  const approvedPlan = await db().planeaIASessionPlan.update({ where: { id: plan.id }, data: { status: "APPROVED", reviewedById: fixture.teacher.id, reviewedAt: new Date() } });
  assert.equal(approvedPlan.status, "APPROVED");

  const request = await createPlaneaIAResourceRequest({ actorId: fixture.teacher.id, institutionId: fixture.institutionA.id, programId: fixture.program.id, courseId: fixture.course.id, academicPeriodId: fixture.period.id, sessionPlanId: plan.id, justification: "Práctica de calidad de software", items: [{ resourceId: fixture.resource.id, nameSnapshot: "Kit de pruebas", category: "SOFTWARE", unit: "licencia", quantity: 2 }] });
  await transitionPlaneaIAResourceRequest({ actorId: fixture.teacher.id, requestId: request.id, toStatus: "SUBMITTED" });
  await transitionPlaneaIAResourceRequest({ actorId: fixture.director.id, requestId: request.id, toStatus: "IN_REVIEW" });
  const decided = await transitionPlaneaIAResourceRequest({ actorId: fixture.director.id, requestId: request.id, toStatus: "APPROVED", note: "Solicitud aprobada para la sesión." });
  assert.equal(decided.status, "APPROVED");
  const source = await getPlaneaIAResourceDocumentSource({ institutionId: fixture.institutionA.id, requestId: request.id });
  assert.equal(source.status, "APPROVED");
  const document = await createPlaneaIADocument({ actorId: fixture.director.id, institutionId: fixture.institutionA.id, requestId: request.id, recipient: { fullName: "Coordinación de laboratorios", organization: "IES PlaneaIA A" }, documentType: "SOLICITUD_RECURSOS", format: "HTML_PRINTABLE", content: { requestId: request.id, resource: "Kit de pruebas" } });
  assert.equal(document.version, 1);
});

test("PlaneaIA bloquea cruces de IES, vigencia vencida y filtraciones en servicios", { skip: !prisma }, async (t) => {
  const fixture = await createFixture();
  t.after(() => cleanupFixture(fixture));

  const agendaInput = { userId: fixture.teacher.id, institutionId: fixture.institutionB.id, programId: fixture.program.id, courseId: fixture.course.id, academicPeriodId: fixture.period.id };
  await assert.rejects(() => getPublishedPlaneaIAAgenda(agendaInput), /contexto institucional/);
  await assert.rejects(() => savePlaneaIAMaterialSuggestions({ actorId: fixture.teacher.id, institutionId: fixture.institutionB.id, sessionPlanId: 999999, courseId: fixture.course.id, results: [] }), /no pertenece/);
  await assert.rejects(() => getPlaneaIAResourceDocumentSource({ institutionId: fixture.institutionB.id, requestId: 999999 }), /no pertenece/);
  const availability = await listPlaneaIAResourceAvailability({ institutionId: fixture.institutionB.id, resourceIds: [fixture.resource.id] });
  assert.deepEqual(availability, []);

  const expired = await db().teachingAssignment.update({ where: { id: fixture.teachingAssignment.id }, data: { endsAt: new Date("2026-01-01T00:00:00.000Z") } });
  assert.equal(expired.endsAt?.getUTCFullYear(), 2026);
  await assert.rejects(() => getPublishedPlaneaIAAgenda({ userId: fixture.teacher.id, institutionId: fixture.institutionA.id, programId: fixture.program.id, courseId: fixture.course.id, academicPeriodId: fixture.period.id }), /asignación docente vigente/);
  await assert.rejects(() => generatePlaneaIASessionPlanProposal({ userId: fixture.teacher.id, institutionId: fixture.institutionB.id, sessionPlanId: 999999, durationMinutes: 90, modality: "PRESENCIAL", locale: "es" }), /no existe/);
});

after(async () => {
  await prisma?.$disconnect();
});
