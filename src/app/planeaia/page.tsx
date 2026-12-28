import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getLocale } from "next-intl/server";
import { DashboardLayout } from "@/app/dashboard/dashboard";
import { ModuleLogo } from "@/components/module-logo";
import { findAcademicModule } from "@/lib/academic-modules";
import { prisma } from "@/lib/prisma";
import { saveTeacherAvailability } from "./actions";
import {
  archiveTeacherAvailability,
  deleteTeacherAvailability,
  generatePlaneaIASessionProposal,
  savePlaneaIASpace,
  archivePlaneaIASpaceAction,
  savePlaneaIAResource,
  archivePlaneaIAResourceAction,
  findPlaneaIAScheduleSlotOptionsAction,
  assignPlaneaIAScheduleAction,
  deletePlaneaIAScheduleAction,
  approvePlaneaIASessionProposal,
  markPlaneaIASessionDelivered,
  createPlaneaIAResourceRequestFromSession,
} from "./actions";
import { PlaneaIASessionTabs } from "./session-tabs";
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
  const appLocale = await getLocale();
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
  const [inventory, canManageInventory, canManageScheduling, teacherMembership] =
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
      prisma.userInstitution.findFirst({
        where: {
          userId,
          institutionId: planeaInstitutionId,
          role: "DOCENTE",
          isActive: true,
          isArchived: false,
        },
        select: { id: true },
      }),
    ]);
  // Una cuenta superadmin puede tener también una vinculación docente, pero
  // su alcance transversal debe prevalecer para consultar y administrar toda
  // la planeación institucional.
  const isTeacherProfile = !platformOperator && Boolean(teacherMembership);
  const canManageTeacherScheduling =
    canManageScheduling && !isTeacherProfile;
  const teacherAssignedSchedules =
    isTeacherProfile && activePeriod
      ? await prisma.planeaIASchedule.findMany({
          where: {
            institutionId: planeaInstitutionId,
            academicPeriodId: activePeriod.id,
            teacherId: userId,
            status: { in: ["DRAFT", "PUBLISHED"] },
          },
          select: { id: true },
          take: 1,
        })
      : [];
  const hasTeacherSchedule = teacherAssignedSchedules.length > 0;
  const hasProgramPlanningContext = Boolean(selectedProgram && activePeriod);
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
            identification: "No registrada",
            email: session.user.email ?? "Sin correo",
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
  const planningSchedule =
    !planningAssignment && activePeriod && selectedProgram && publishedMap
      ? await prisma.planeaIASchedule.findFirst({
          where: {
            institutionId: planeaInstitutionId,
            programId: selectedProgram.id,
            academicPeriodId: activePeriod.id,
            status: { in: ["DRAFT", "PUBLISHED"] },
            ...(canManageTeacherScheduling ? {} : { teacherId: userId }),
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
  const planningContext = planningAssignment
    ? {
        id: planningAssignment.id,
        scheduleId: null,
        programId: planningAssignment.programId,
        courseId: planningAssignment.courseId,
        academicPeriodId: planningAssignment.academicPeriodId,
        groupCode: planningAssignment.groupCode,
        courseLabel: planningAssignment.course.name,
        periodLabel: `${planningAssignment.academicPeriod.name} · ${planningAssignment.academicPeriod.code}`,
      }
    : planningSchedule
      ? {
          id: null,
          scheduleId: planningSchedule.id,
          programId: planningSchedule.programId,
          courseId: planningSchedule.courseId,
          academicPeriodId: planningSchedule.academicPeriodId,
          groupCode: planningSchedule.groupCode,
          courseLabel: planningSchedule.course.name,
          periodLabel: `${planningSchedule.academicPeriod.name} · ${planningSchedule.academicPeriod.code}`,
        }
      : null;
  const planningSource = planningContext
    ? await getPublishedPlaneaIAAgenda({
        userId,
        institutionId: planeaInstitutionId,
        programId: planningContext.programId,
        courseId: planningContext.courseId,
        academicPeriodId: planningContext.academicPeriodId,
        requireAssignment: false,
      }).catch(() => null)
    : null;
  const scheduleOccurrences = activePeriod
    ? await prisma.planeaIAScheduleOccurrence.findMany({
        where: {
          institutionId: planeaInstitutionId,
          schedule: {
            ...(canManageTeacherScheduling ? {} : { teacherId: userId }),
            academicPeriodId: activePeriod.id,
            // El docente puede consultar sus sesiones asignadas aunque aún
            // estén en borrador; la edición y publicación siguen restringidas
            // por las reglas de programación.
            status: { in: ["DRAFT", "PUBLISHED"] },
            ...(selectedProgram
              ? { programId: selectedProgram.id }
              : isTeacherProfile && hasTeacherSchedule
                ? {}
                : { programId: -1 }),
          },
        },
        include: {
          schedule: {
            select: {
              id: true,
              programId: true,
              courseId: true,
              academicPeriodId: true,
              teachingAssignmentId: true,
              course: { select: { name: true, code: true, credits: true } },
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
  const agendaSources = await Promise.all(
    Array.from(
      new Map(
        scheduleOccurrences.map((occurrence) => {
          const schedule = occurrence.schedule;
          const key = `${schedule.programId}-${schedule.courseId}-${schedule.academicPeriodId}`;
          return [key, {
            key,
            programId: schedule.programId,
            courseId: schedule.courseId,
            academicPeriodId: schedule.academicPeriodId,
          }] as const;
        }),
      ).values(),
    ).map(async (source) => {
      const agenda = await getPublishedPlaneaIAAgenda({
        userId,
        institutionId: planeaInstitutionId,
        programId: source.programId,
        courseId: source.courseId,
        academicPeriodId: source.academicPeriodId,
        requireAssignment: false,
      }).catch(() => null);
      return [source.key, agenda?.agenda.agenda.items.filter((item) => item.topic.trim()) ?? []] as const;
    }),
  );
  const agendaByCourse = new Map(agendaSources);
  const sessionPlanKeys = scheduleOccurrences.map((occurrence) => `${occurrence.schedule.courseId}-session-${occurrence.id}`);
  const sessionPlans = sessionPlanKeys.length
    ? await prisma.planeaIASessionPlan.findMany({
        where: {
          institutionId: planeaInstitutionId,
          academicPeriodId: activePeriod?.id,
          sessionKey: { in: sessionPlanKeys },
          status: { not: "ARCHIVED" },
        },
        orderBy: [{ sessionKey: "asc" }, { version: "desc" }],
        select: {
          id: true,
          version: true,
          sessionKey: true,
          status: true,
          content: true,
          sessionDate: true,
          agendaSelections: { select: { agendaItemId: true } },
        },
      })
    : [];
  const sessionPlanStatusByKey = new Map<string, string>();
  const sessionPlanByKey = new Map<
    string,
    {
      id: number;
      version: number;
      status: string;
      content: Record<string, unknown>;
      agendaItemIds: string[];
      sessionDate: string | null;
      versions: Array<{
        id: number;
        version: number;
        status: string;
        content: Record<string, unknown>;
        agendaItemIds: string[];
        sessionDate: string | null;
      }>;
    }
  >();
  for (const sessionPlan of sessionPlans) {
    if (!sessionPlanStatusByKey.has(sessionPlan.sessionKey)) {
      sessionPlanStatusByKey.set(sessionPlan.sessionKey, sessionPlan.status);
      const versionRecord = {
        id: sessionPlan.id,
        version: sessionPlan.version,
        status: sessionPlan.status,
        content:
          sessionPlan.content && typeof sessionPlan.content === "object" && !Array.isArray(sessionPlan.content)
            ? (sessionPlan.content as Record<string, unknown>)
            : {},
        agendaItemIds: sessionPlan.agendaSelections.map((selection) => selection.agendaItemId),
        sessionDate: sessionPlan.sessionDate?.toISOString().slice(0, 10) ?? null,
      };
      sessionPlanByKey.set(sessionPlan.sessionKey, {
        ...versionRecord,
        versions: [versionRecord],
      });
    } else {
      const current = sessionPlanByKey.get(sessionPlan.sessionKey);
      if (current) {
        current.versions.push({
          id: sessionPlan.id,
          version: sessionPlan.version,
          status: sessionPlan.status,
          content:
            sessionPlan.content && typeof sessionPlan.content === "object" && !Array.isArray(sessionPlan.content)
              ? (sessionPlan.content as Record<string, unknown>)
              : {},
          agendaItemIds: sessionPlan.agendaSelections.map((selection) => selection.agendaItemId),
          sessionDate: sessionPlan.sessionDate?.toISOString().slice(0, 10) ?? null,
        });
      }
    }
  }
  const scheduleRows =
    activePeriod && (selectedProgram || (isTeacherProfile && hasTeacherSchedule))
      ? await prisma.planeaIASchedule.findMany({
          where: {
            institutionId: planeaInstitutionId,
            academicPeriodId: activePeriod.id,
            ...(selectedProgram ? { programId: selectedProgram.id } : {}),
            status: { in: ["DRAFT", "PUBLISHED"] },
            ...(canManageTeacherScheduling ? {} : { teacherId: userId }),
          },
          orderBy: [{ dayOfWeek: "asc" }, { startMinute: "asc" }],
          select: {
            id: true,
            programId: true,
            courseId: true,
            teacherId: true,
            spaceId: true,
            dayOfWeek: true,
            startMinute: true,
            endMinute: true,
            groupCode: true,
            locationLabel: true,
            resourceLabel: true,
            sessionLink: true,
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
    programId: occurrence.schedule.programId,
    courseId: occurrence.schedule.courseId,
    academicPeriodId: occurrence.schedule.academicPeriodId,
    scheduleId: occurrence.schedule.id,
    teachingAssignmentId: occurrence.schedule.teachingAssignmentId,
    planStatus: sessionPlanStatusByKey.get(`${occurrence.schedule.courseId}-session-${occurrence.id}`) ?? null,
    sessionPlanId: sessionPlanByKey.get(`${occurrence.schedule.courseId}-session-${occurrence.id}`)?.id,
    sessionPlanContent: sessionPlanByKey.get(`${occurrence.schedule.courseId}-session-${occurrence.id}`)?.content,
    deliveryStatus: typeof sessionPlanByKey.get(`${occurrence.schedule.courseId}-session-${occurrence.id}`)?.content.deliveryStatus === "string"
      ? sessionPlanByKey.get(`${occurrence.schedule.courseId}-session-${occurrence.id}`)?.content.deliveryStatus as string
      : null,
    sessionPlanAgendaItemIds: sessionPlanByKey.get(`${occurrence.schedule.courseId}-session-${occurrence.id}`)?.agendaItemIds,
    sessionPlanVersion: sessionPlanByKey.get(`${occurrence.schedule.courseId}-session-${occurrence.id}`)?.version,
    sessionPlanSessionDate: sessionPlanByKey.get(`${occurrence.schedule.courseId}-session-${occurrence.id}`)?.sessionDate,
    sessionPlanVersions: sessionPlanByKey.get(`${occurrence.schedule.courseId}-session-${occurrence.id}`)?.versions,
    groupCode: occurrence.schedule.groupCode,
    courseCode: occurrence.schedule.course.code ?? "Sin código",
    courseCredits: occurrence.schedule.course.credits,
    agenda: agendaByCourse.get(
      `${occurrence.schedule.programId}-${occurrence.schedule.courseId}-${occurrence.schedule.academicPeriodId}`,
    ),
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
    teacherEmail: rule.teacher.email ?? "Sin correo",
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
  const teacherCourseCount = new Set(scheduleRows.map((schedule) => schedule.courseId)).size;
  const pendingSessionCount = sessionEvents.filter((event) => event.planStatus !== "APPROVED").length;
  const plannedSessionCount = sessionEvents.length - pendingSessionCount;
  const teacherAvailabilityConfigured = availabilityRows.some((row) => row.status === "ACTIVE");
  return (
    <DashboardLayout
      userName={session.user.name ?? session.user.email ?? "Docente"}
      activePath="/modulos/planeaia"
    >
      <main className={`module-workspace module-theme-${academicModule.tone}${isTeacherProfile ? " planeaia-teacher-view" : ""}`}>
        <section className="module-workspace-hero">
          <div className="module-workspace-heading">
            <ModuleLogo
              className="module-workspace-logo"
              module={academicModule}
              variant="display"
            />
            <div>
              <p className="eyebrow">PlaneaIA · Agenda docente</p>
              <h1>{isTeacherProfile ? "Tu jornada docente en PlaneaIA" : "Planea tus sesiones con contexto"}</h1>
              <p>
                IES activa:{" "}
                {context.activeInstitution.localNameOverride ??
                  context.activeInstitution.officialName}
                . {isTeacherProfile
                  ? "Consulta tu horario, disponibilidad y planea cada sesión con la agenda de SyllabIA."
                  : "Registra disponibilidad y consulta las sesiones publicadas para alinear tu planeación con SyllabIA."}
              </p>
            </div>
          </div>
        </section>
        {hasTeacherSchedule ? (
          <section className="curricia-context-panel planeaia-teacher-schedule-context" aria-label="Horario docente asignado">
            <div className="curricia-context-title">
              <div>
                <strong>Mi horario docente</strong>
                <span>
                  PlaneaIA cargó automáticamente las sesiones asignadas en el período {activePeriod?.name ?? "actual"}. Selecciona una sesión para continuar con su planeación.
                </span>
              </div>
            </div>
          </section>
        ) : (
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
        )}
        {isTeacherProfile ? (
          <section className="planeaia-teacher-overview" aria-labelledby="planeaia-teacher-overview-title">
            <div className="planeaia-teacher-overview-heading">
              <div>
                <p className="eyebrow">Resumen docente</p>
                <h2 id="planeaia-teacher-overview-title">Tu período académico</h2>
                <p>Un vistazo rápido a tu carga programada y al avance de tus planes de clase.</p>
              </div>
              <span className="planeaia-teacher-overview-period">{activePeriod ? `${activePeriod.name} · ${activePeriod.code}` : "Sin período activo"}</span>
            </div>
            <div className="planeaia-teacher-metrics">
              <div><span>Cursos asignados</span><strong>{teacherCourseCount}</strong></div>
              <div><span>Sesiones pendientes</span><strong>{pendingSessionCount}</strong></div>
              <div><span>Sesiones planeadas</span><strong>{plannedSessionCount}</strong></div>
              <div className={teacherAvailabilityConfigured ? "is-ready" : "is-pending"}><span>Disponibilidad</span><strong>{teacherAvailabilityConfigured ? "Configurada" : "Pendiente"}</strong></div>
            </div>
          </section>
        ) : null}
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
        {!isTeacherProfile ? (
          <PlaneaIAInventoryManagement
            spaces={inventory.spaces}
            resources={inventory.resources}
            canManage={canManageInventory}
            saveSpace={savePlaneaIASpace}
            archiveSpace={archivePlaneaIASpaceAction}
            saveResource={savePlaneaIAResource}
            archiveResource={archivePlaneaIAResourceAction}
          />
        ) : null}
        {activePeriod && ((selectedProgram && publishedMap) || hasTeacherSchedule) ? (
          <PlaneaIAWeeklySchedulePlanner
            programId={selectedProgram?.id ?? scheduleRows[0]?.programId ?? 0}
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
            courses={(publishedMap?.courses ?? []).map((item) => ({
              id: item.course.id,
              code: item.course.code,
              name: item.course.name,
              termNumber: item.term.number,
            }))}
            teachers={availabilityAudience.teachers}
            spaces={inventory.spaces
              .filter((space) => space.status === "ACTIVE")
              .map((space) => ({
                id: space.id,
                name: space.name,
                type: space.type,
                capacity: space.capacity,
                locationLabel: space.locationLabel,
              }))}
            canManage={canManageTeacherScheduling}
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
              sessionLink: schedule.sessionLink,
              modality: schedule.modality,
              status: schedule.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
            }))}
            findSlotOptions={findPlaneaIAScheduleSlotOptionsAction}
            assignSchedule={assignPlaneaIAScheduleAction}
            deleteSchedule={deletePlaneaIAScheduleAction}
          />
        ) : null}
        {!selectedProgram && !hasTeacherSchedule ? (
          <section className="planeaia-proposal-empty" role="status">
            <strong>
              Selecciona un programa académico para iniciar la planeación.
            </strong>
            <p>
              PlaneaIA solo presenta contenidos respaldados por una malla
              publicada y una agenda SyllabIA disponible.
            </p>
          </section>
        ) : selectedProgram && !publishedMap ? (
          <section className="planeaia-proposal-empty" role="status">
            <strong>
              El programa no tiene una malla curricular publicada.
            </strong>
            <p>
              Publica la malla en CurricIA antes de usarla como fuente oficial
              en PlaneaIA. Los borradores no se pueden utilizar.
            </p>
          </section>
        ) : hasTeacherSchedule || (planningContext && planningSource) ? null : (
          <section className="planeaia-proposal-empty" role="status">
            <strong>
              Selecciona un curso con agenda SyllabIA para iniciar la planeación
              asistida.
            </strong>
            <p>
              Las agendas en borrador también pueden utilizarse para continuar
              el proceso y generar una propuesta editable.
            </p>
          </section>
        )}
        {hasProgramPlanningContext || (hasTeacherSchedule && Boolean(activePeriod)) ? (
          <PlaneaIASessionTabs
            events={sessionEvents}
            selectedPeriodLabel={`${activePeriod.name} · ${activePeriod.code}`}
            defaultLocale={appLocale}
            generateSessionProposal={generatePlaneaIASessionProposal}
            approveSessionProposal={approvePlaneaIASessionProposal}
            markSessionDelivered={markPlaneaIASessionDelivered}
            createResourceRequest={createPlaneaIAResourceRequestFromSession}
          />
        ) : null}
      </main>
    </DashboardLayout>
  );
}
