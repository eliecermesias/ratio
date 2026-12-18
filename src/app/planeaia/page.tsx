import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { DashboardLayout } from "@/app/dashboard/dashboard";
import { ModuleLogo } from "@/components/module-logo";
import { findAcademicModule } from "@/lib/academic-modules";
import { prisma } from "@/lib/prisma";
import { saveTeacherAvailability } from "./actions";
import {
  archiveTeacherAvailability,
  deleteTeacherAvailability,
  generatePlaneaIASessionProposal,
  approvePlaneaIASessionProposal,
  createPlaneaIAResourceRequestFromSession,
  savePlaneaIASpace,
  archivePlaneaIASpaceAction,
  savePlaneaIAResource,
  archivePlaneaIAResourceAction,
  findPlaneaIAScheduleSlotOptionsAction,
  assignPlaneaIAScheduleAction,
  deletePlaneaIAScheduleAction,
} from "./actions";
import { PlaneaIACalendar } from "./planeaia-calendar";
import { PlaneaIASessionPlanning } from "./session-planning";
import { getPublishedPlaneaIAAgenda } from "@/lib/planeaia/agenda-service";
import { listPlaneaIAAvailabilityAudience } from "@/lib/planeaia/availability-authorization";
import { getCurriciaPrograms } from "@/lib/curricia/access";
import { isPlatformOperator, isSuperadmin } from "@/lib/catalog/access";
import { CurriciaProgramSelector } from "@/app/curricia/context-selector";
import { PlaneaIAAvailabilityTable } from "./availability-table";
import { PlaneaIAInventoryManagement } from "./inventory-management";
import { PlaneaIAWeeklySchedulePlanner } from "./weekly-schedule-planner";
import {
  canManagePlaneaIAInventory,
  listPlaneaIAInventory,
} from "@/lib/planeaia/inventory-service";
import { canManagePlaneaIAScheduling } from "@/lib/planeaia/schedule-service";

function minuteIso(date: string, minute: number) {
  const hour = String(Math.floor(minute / 60)).padStart(2, "0");
  const minutes = String(minute % 60).padStart(2, "0");
  return `${date}T${hour}:${minutes}:00`;
}

export default async function PlaneaIAPage({
  searchParams,
}: {
  searchParams: Promise<{
    institutionId?: string;
    programId?: string;
    academicPeriodId?: string;
  }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth");
  const userId = Number(session.user.id);
  const params = await searchParams;
  const requestedInstitutionId = Number(params.institutionId);
  const requestedAcademicPeriodId = Number(params.academicPeriodId);
  const validRequestedInstitutionId =
    Number.isInteger(requestedInstitutionId) && requestedInstitutionId > 0
      ? requestedInstitutionId
      : undefined;
  const [platformOperator, superadmin, context] = await Promise.all([
    isPlatformOperator(userId),
    isSuperadmin(userId),
    prisma.userActiveContext.findUnique({
      where: { userId },
      select: {
        activeInstitutionId: true,
        activeInstitution: {
          select: { officialName: true, localNameOverride: true },
        },
      },
    }),
  ]);
  const academicModule = findAcademicModule("planeaia")!;
  if (!context)
    return (
      <DashboardLayout
        userName={session.user.name ?? session.user.email ?? "Docente"}
        activePath="/modulos/planeaia"
      >
        <main className="module-workspace">
          <section className="module-workspace-hero">
            <div className="module-workspace-heading">
              <ModuleLogo
                className="module-workspace-logo"
                module={academicModule}
                variant="display"
              />
              <div>
                <p className="eyebrow">PlaneaIA</p>
                <h1>Planeación de sesiones</h1>
                <p>
                  Selecciona una IES activa para consultar tu calendario
                  docente.
                </p>
              </div>
            </div>
          </section>
        </main>
      </DashboardLayout>
    );
  const canChooseInstitution = platformOperator && !superadmin;
  const selectedInstitutionId = superadmin
    ? context.activeInstitutionId
    : canChooseInstitution
      ? validRequestedInstitutionId
      : context.activeInstitutionId;
  const planeaInstitutionId =
    selectedInstitutionId ?? context.activeInstitutionId;
  const institutionScope = platformOperator
    ? (selectedInstitutionId ?? -1)
    : undefined;
  const [programs, selectedInstitution] = await Promise.all([
    getCurriciaPrograms(userId, institutionScope),
    canChooseInstitution && selectedInstitutionId
      ? prisma.institution.findFirst({
          where: {
            id: selectedInstitutionId,
            isEnabled: true,
            officialStatus: "ACTIVE",
          },
          select: {
            id: true,
            officialName: true,
            localNameOverride: true,
            municipalityName: true,
          },
        })
      : Promise.resolve(null),
  ]);
  const contextualPrograms = selectedInstitutionId
    ? programs.filter(
        ({ program }) => program.institutionId === selectedInstitutionId,
      )
    : [];
  const selectedProgram = contextualPrograms.find(
    ({ program }) => program.id === Number(params.programId),
  )?.program;
  const visiblePrograms = contextualPrograms.map(({ program }) => ({
    id: program.id,
    name: program.localNameOverride ?? program.officialName,
    institutionId: program.institutionId,
    institutionName:
      program.institution.localNameOverride ?? program.institution.officialName,
    facultyId: program.faculty?.id ?? null,
    facultyName: program.faculty?.name ?? "Sin facultad",
  }));
  const periods = await prisma.academicPeriod.findMany({
    where: {
      institutionId: planeaInstitutionId,
      status: { in: ["PLANNED", "OPEN"] },
    },
    orderBy: [{ isCurrent: "desc" }, { startsAt: "asc" }],
    select: {
      id: true,
      code: true,
      name: true,
      startsAt: true,
      endsAt: true,
      status: true,
    },
  });
  const activePeriod =
    periods.find(
      (period) =>
        Number.isInteger(requestedAcademicPeriodId) &&
        requestedAcademicPeriodId > 0 &&
        period.id === requestedAcademicPeriodId,
    ) ??
    periods.find((period) => period.status === "OPEN") ??
    periods[0];
  const publishedMap = selectedProgram
    ? await prisma.curriculumMap.findFirst({
        where: {
          institutionId: selectedProgram.institutionId,
          programId: selectedProgram.id,
          status: "CURRENT",
        },
        orderBy: { version: "desc" },
        select: {
          id: true,
          version: true,
          courses: {
            orderBy: [{ term: { number: "asc" } }, { position: "asc" }],
            select: {
              courseId: true,
              term: { select: { number: true } },
              course: { select: { id: true, code: true, name: true } },
            },
          },
        },
      })
    : null;
  const [inventory, canManageInventory, canManageScheduling] =
    await Promise.all([
      listPlaneaIAInventory(planeaInstitutionId),
      canManagePlaneaIAInventory(userId, planeaInstitutionId),
      selectedProgram
        ? canManagePlaneaIAScheduling({
            actorId: userId,
            institutionId: planeaInstitutionId,
            programId: selectedProgram.id,
            facultyId: selectedProgram.faculty?.id,
          })
        : Promise.resolve(false),
    ]);
  const availabilityAudience = activePeriod
    ? await listPlaneaIAAvailabilityAudience({
        actorId: userId,
        institutionId: planeaInstitutionId,
        academicPeriodId: activePeriod.id,
      })
    : {
        canManageAnyTeacher: false,
        teacherIds: [userId],
        teachers: [
          {
            id: userId,
            label: session.user.name ?? session.user.email ?? "Docente",
          },
        ],
      };
  const managedRules =
    periods.length && availabilityAudience.teacherIds.length
      ? await prisma.planeaIATeacherAvailabilityRule.findMany({
          where: {
            institutionId: planeaInstitutionId,
            academicPeriodId: { in: periods.map((period) => period.id) },
            teacherId: { in: availabilityAudience.teacherIds },
            status: { in: ["ACTIVE", "ARCHIVED"] },
          },
          orderBy: [
            { teacherId: "asc" },
            { academicPeriodId: "desc" },
            { dayOfWeek: "asc" },
            { startMinute: "asc" },
          ],
          include: {
            teacher: {
              select: {
                name: true,
                email: true,
                profile: { select: { documentNumber: true } },
              },
            },
            academicPeriod: { select: { id: true, name: true, code: true } },
          },
        })
      : [];
  const planningAssignment =
    activePeriod && selectedProgram && publishedMap
      ? await prisma.teachingAssignment.findFirst({
          where: {
            userId,
            institutionId: planeaInstitutionId,
            programId: selectedProgram.id,
            academicPeriodId: activePeriod.id,
            status: "ACTIVE",
            startsAt: { lte: new Date() },
            OR: [{ endsAt: null }, { endsAt: { gte: new Date() } }],
          },
          orderBy: { id: "asc" },
          select: {
            id: true,
            programId: true,
            courseId: true,
            academicPeriodId: true,
            groupCode: true,
            course: { select: { name: true } },
            academicPeriod: { select: { name: true, code: true } },
          },
        })
      : null;
  const planningSource = planningAssignment
    ? await getPublishedPlaneaIAAgenda({
        userId,
        institutionId: planeaInstitutionId,
        programId: planningAssignment.programId,
        courseId: planningAssignment.courseId,
        academicPeriodId: planningAssignment.academicPeriodId,
      }).catch(() => null)
    : null;
  const scheduleOccurrences = activePeriod
    ? await prisma.planeaIAScheduleOccurrence.findMany({
        where: {
          institutionId: planeaInstitutionId,
          schedule: {
            ...(canManageScheduling ? {} : { teacherId: userId }),
            academicPeriodId: activePeriod.id,
            status: canManageScheduling
              ? { in: ["DRAFT", "PUBLISHED"] }
              : "PUBLISHED",
            ...(selectedProgram
              ? { programId: selectedProgram.id }
              : { programId: -1 }),
          },
        },
        include: {
          schedule: {
            select: {
              id: true,
              course: { select: { name: true } },
              groupCode: true,
              startMinute: true,
              endMinute: true,
              locationLabel: true,
              status: true,
            },
          },
        },
        orderBy: { occurrenceDate: "asc" },
      })
    : [];
  const scheduleRows =
    activePeriod && selectedProgram
      ? await prisma.planeaIASchedule.findMany({
          where: {
            institutionId: planeaInstitutionId,
            academicPeriodId: activePeriod.id,
            programId: selectedProgram.id,
            status: { in: ["DRAFT", "PUBLISHED"] },
            ...(canManageScheduling ? {} : { teacherId: userId }),
          },
          orderBy: [{ dayOfWeek: "asc" }, { startMinute: "asc" }],
          select: {
            id: true,
            courseId: true,
            teacherId: true,
            spaceId: true,
            dayOfWeek: true,
            startMinute: true,
            endMinute: true,
            groupCode: true,
            locationLabel: true,
            resourceLabel: true,
            modality: true,
            status: true,
            course: { select: { name: true, code: true } },
            teacher: {
              select: {
                name: true,
                email: true,
                profile: { select: { documentNumber: true } },
              },
            },
          },
        })
      : [];
  const sessionEvents = scheduleOccurrences.map((occurrence) => ({
    id: `session-${occurrence.id}`,
    title: occurrence.schedule.course.name,
    start: minuteIso(
      occurrence.occurrenceDate.toISOString().slice(0, 10),
      occurrence.schedule.startMinute,
    ),
    end: minuteIso(
      occurrence.occurrenceDate.toISOString().slice(0, 10),
      occurrence.schedule.endMinute,
    ),
    category: occurrence.schedule.status === "DRAFT" ? "borrador" : "sesion",
    location: occurrence.schedule.locationLabel ?? undefined,
    description: `${occurrence.schedule.groupCode ? `Grupo ${occurrence.schedule.groupCode}` : occurrence.schedule.status === "DRAFT" ? "Borrador" : "Sesión publicada"}.`,
  }));
  const availabilityRows = managedRules.map((rule) => ({
    id: rule.id,
    teacherId: rule.teacherId,
    teacher:
      rule.teacher.name ?? rule.teacher.email ?? `Docente ${rule.teacherId}`,
    period: `${rule.academicPeriod.name} · ${rule.academicPeriod.code}`,
    periodId: rule.academicPeriod.id,
    dayOfWeek: rule.dayOfWeek,
    startMinute: rule.startMinute,
    endMinute: rule.endMinute,
    startsOn: rule.startsOn.toISOString().slice(0, 10),
    endsOn: rule.endsOn.toISOString().slice(0, 10),
    timeZone: rule.timeZone,
    dedicationType: rule.dedicationType,
    status: rule.status,
  }));
  return (
    <DashboardLayout
      userName={session.user.name ?? session.user.email ?? "Docente"}
      activePath="/modulos/planeaia"
    >
      <main className={`module-workspace module-theme-${academicModule.tone}`}>
        <section className="module-workspace-hero">
          <div className="module-workspace-heading">
            <ModuleLogo
              className="module-workspace-logo"
              module={academicModule}
              variant="display"
            />
            <div>
              <p className="eyebrow">PlaneaIA · Agenda docente</p>
              <h1>Planea tus sesiones con contexto</h1>
              <p>
                IES activa:{" "}
                {context.activeInstitution.localNameOverride ??
                  context.activeInstitution.officialName}
                . Registra disponibilidad y consulta las sesiones publicadas
                para alinear tu planeación con SyllabIA.
              </p>
            </div>
          </div>
        </section>
        <section
          className="curricia-context-panel"
          aria-label="Seleccionar contexto de PlaneaIA"
        >
          <div className="curricia-context-title">
            <div>
              <strong>
                {canChooseInstitution
                  ? "Contexto de PlaneaIA"
                  : `IES activa: ${context.activeInstitution.localNameOverride ?? context.activeInstitution.officialName}`}
              </strong>
              <span>
                Filtra por{" "}
                {canChooseInstitution
                  ? "IES, facultad y programa"
                  : "facultad y programa de la IES activa"}{" "}
                para consultar la malla publicada y la agenda SyllabIA.
              </span>
            </div>
          </div>
          <CurriciaProgramSelector
            institutions={
              canChooseInstitution
                ? selectedInstitution
                  ? [
                      {
                        id: selectedInstitution.id,
                        name:
                          selectedInstitution.localNameOverride ??
                          selectedInstitution.officialName,
                        municipalityName: selectedInstitution.municipalityName,
                      },
                    ]
                  : []
                : undefined
            }
            programs={visiblePrograms}
            selectedInstitutionId={selectedInstitutionId}
            selectedProgramId={selectedProgram?.id}
          />
        </section>
        {activePeriod ? (
          <PlaneaIAAvailabilityTable
            rows={availabilityRows}
            periods={periods.map((period) => ({
              id: period.id,
              label: `${period.name} · ${period.code}`,
              startsOn: period.startsAt.toISOString().slice(0, 10),
              endsOn: period.endsAt.toISOString().slice(0, 10),
            }))}
            teachers={availabilityAudience.teachers}
            selectedPeriodId={activePeriod.id}
            currentTeacherId={userId}
            canManageAnyTeacher={availabilityAudience.canManageAnyTeacher}
            saveAvailability={saveTeacherAvailability}
            archiveAvailability={archiveTeacherAvailability}
            deleteAvailability={deleteTeacherAvailability}
          />
        ) : null}
        <PlaneaIAInventoryManagement
          spaces={inventory.spaces}
          resources={inventory.resources}
          canManage={canManageInventory}
          saveSpace={savePlaneaIASpace}
          archiveSpace={archivePlaneaIASpaceAction}
          saveResource={savePlaneaIAResource}
          archiveResource={archivePlaneaIAResourceAction}
        />
        {selectedProgram && publishedMap && activePeriod ? (
          <PlaneaIAWeeklySchedulePlanner
            programId={selectedProgram.id}
            period={{
              id: activePeriod.id,
              label: `${activePeriod.name} · ${activePeriod.code}`,
              startsOn: activePeriod.startsAt.toISOString().slice(0, 10),
              endsOn: activePeriod.endsAt.toISOString().slice(0, 10),
            }}
            periods={periods.map((period) => ({
              id: period.id,
              label: `${period.name} · ${period.code}`,
              status: period.status === "OPEN" ? "OPEN" : "PLANNED",
            }))}
            courses={publishedMap.courses.map((item) => ({
              id: item.course.id,
              code: item.course.code,
              name: item.course.name,
              termNumber: item.term.number,
            }))}
            spaces={inventory.spaces
              .filter((space) => space.status === "ACTIVE")
              .map((space) => ({
                id: space.id,
                name: space.name,
                type: space.type,
                capacity: space.capacity,
              }))}
            canManage={canManageScheduling}
            schedules={scheduleRows.map((schedule) => ({
              id: schedule.id,
              courseId: schedule.courseId,
              teacherId: schedule.teacherId,
              spaceId: schedule.spaceId,
              dayOfWeek: schedule.dayOfWeek,
              startMinute: schedule.startMinute,
              endMinute: schedule.endMinute,
              courseLabel: `${schedule.course.code ?? "Sin código"} · ${schedule.course.name}`,
              teacherLabel:
                schedule.teacher?.name ??
                schedule.teacher?.email ??
                "Sin docente",
              teacherIdentification:
                schedule.teacher?.profile?.documentNumber ?? "No registrada",
              teacherEmail: schedule.teacher?.email ?? "Sin correo",
              groupCode: schedule.groupCode,
              locationLabel: schedule.locationLabel,
              resourceLabel: schedule.resourceLabel,
              modality: schedule.modality,
              status: schedule.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
            }))}
            findSlotOptions={findPlaneaIAScheduleSlotOptionsAction}
            assignSchedule={assignPlaneaIAScheduleAction}
            deleteSchedule={deletePlaneaIAScheduleAction}
          />
        ) : null}
        {!selectedProgram ? (
          <section className="planeaia-proposal-empty" role="status">
            <strong>
              Selecciona un programa académico para iniciar la planeación.
            </strong>
            <p>
              PlaneaIA solo presenta contenidos respaldados por una malla
              publicada y una agenda SyllabIA publicada.
            </p>
          </section>
        ) : !publishedMap ? (
          <section className="planeaia-proposal-empty" role="status">
            <strong>
              El programa no tiene una malla curricular publicada.
            </strong>
            <p>
              Publica la malla en CurricIA antes de usarla como fuente oficial
              en PlaneaIA. Los borradores no se pueden utilizar.
            </p>
          </section>
        ) : planningAssignment && planningSource ? (
          <PlaneaIASessionPlanning
            assignment={{
              id: planningAssignment.id,
              programId: planningAssignment.programId,
              courseId: planningAssignment.courseId,
              academicPeriodId: planningAssignment.academicPeriodId,
              courseLabel: planningAssignment.course.name,
              periodLabel: `${planningAssignment.academicPeriod.name} · ${planningAssignment.academicPeriod.code}`,
              groupCode: planningAssignment.groupCode,
            }}
            agenda={planningSource.agenda.agenda.items}
            generateProposal={generatePlaneaIASessionProposal}
            approveProposal={approvePlaneaIASessionProposal}
            createResourceRequest={createPlaneaIAResourceRequestFromSession}
          />
        ) : (
          <section className="planeaia-proposal-empty" role="status">
            <strong>
              La planeación asistida aparecerá cuando exista una asignación
              docente vigente y una agenda SyllabIA publicada.
            </strong>
            <p>
              La agenda externa o incompleta no se presenta como referencia
              oficial.
            </p>
          </section>
        )}
        <PlaneaIACalendar
          events={sessionEvents}
          periods={periods.map((period) => ({
            id: period.id,
            label: `${period.name} · ${period.code}`,
            startsOn: period.startsAt.toISOString().slice(0, 10),
            endsOn: period.endsAt.toISOString().slice(0, 10),
          }))}
          selectedPeriodId={activePeriod?.id}
          timeZone="America/Bogota"
          saveAvailability={saveTeacherAvailability}
          showAvailabilityEditor={false}
        />
      </main>
    </DashboardLayout>
  );
}
