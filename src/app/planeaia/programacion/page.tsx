import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { DashboardLayout } from "@/app/dashboard/dashboard";
import { ModuleLogo } from "@/components/module-logo";
import { findAcademicModule } from "@/lib/academic-modules";
import { prisma } from "@/lib/prisma";
import { PlaneaIAProgramacionTable } from "../programacion-table";

const leadershipCodes = [
  "DIRECTOR_PROGRAMA",
  "DECANO",
  "VICERRECTOR_ACADEMICO",
  "RECTOR",
] as const;

export default async function PlaneaIAProgramacionPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth");
  const userId = Number(session.user.id);
  const context = await prisma.userActiveContext.findUnique({
    where: { userId },
    select: {
      activeInstitutionId: true,
      activeInstitution: {
        select: { officialName: true, localNameOverride: true },
      },
    },
  });
  if (!context) redirect("/seleccionar-ies");
  const assignments = await prisma.responsibilityAssignment.findMany({
    where: {
      userId,
      institutionId: context.activeInstitutionId,
      status: "ACTIVE",
      responsibility: { code: { in: [...leadershipCodes] }, isActive: true },
    },
    select: {
      scopeType: true,
      scopeId: true,
      responsibility: { select: { code: true } },
    },
  });
  const hasVicerrectorRead = assignments.some(
    (assignment) =>
      assignment.responsibility.code === "VICERRECTOR_ACADEMICO" ||
      assignment.responsibility.code === "RECTOR",
  );
  const programIds = assignments
    .filter(
      (assignment) =>
        assignment.responsibility.code === "DIRECTOR_PROGRAMA" &&
        assignment.scopeType === "PROGRAM" &&
        assignment.scopeId,
    )
    .map((assignment) => assignment.scopeId!);
  const facultyIds = assignments
    .filter(
      (assignment) =>
        assignment.responsibility.code === "DECANO" &&
        assignment.scopeType === "FACULTY" &&
        assignment.scopeId,
    )
    .map((assignment) => assignment.scopeId!);
  if (!hasVicerrectorRead && !programIds.length && !facultyIds.length)
    redirect("/planeaia");
  const schedules = await prisma.planeaIASchedule.findMany({
    where: {
      institutionId: context.activeInstitutionId,
      ...(hasVicerrectorRead
        ? {}
        : {
            OR: [
              { programId: { in: programIds.length ? programIds : [-1] } },
              ...(facultyIds.length
                ? [{ program: { facultyId: { in: facultyIds } } }]
                : []),
            ],
          }),
    },
    orderBy: [
      { academicPeriod: { startsAt: "desc" } },
      { dayOfWeek: "asc" },
      { startMinute: "asc" },
    ],
    select: {
      id: true,
      groupCode: true,
      dayOfWeek: true,
      startMinute: true,
      endMinute: true,
      recurrenceStartsOn: true,
      recurrenceEndsOn: true,
      timeZone: true,
      modality: true,
      locationLabel: true,
      status: true,
      program: { select: { officialName: true, localNameOverride: true } },
      course: { select: { name: true } },
      academicPeriod: { select: { name: true, code: true } },
      teacher: { select: { name: true, email: true } },
    },
  });
  const weekday = [
    "",
    "Lunes",
    "Martes",
    "Miércoles",
    "Jueves",
    "Viernes",
    "Sábado",
    "Domingo",
  ];
  const rows = schedules.map((schedule) => ({
    id: schedule.id,
    program:
      schedule.program.localNameOverride ?? schedule.program.officialName,
    course: schedule.course.name,
    period: `${schedule.academicPeriod.name} · ${schedule.academicPeriod.code}`,
    group: schedule.groupCode ?? "",
    teacher:
      schedule.teacher?.name ??
      schedule.teacher?.email ??
      "Docente sin asignar",
    day: weekday[schedule.dayOfWeek] ?? "Día pendiente",
    time: `${String(Math.floor(schedule.startMinute / 60)).padStart(2, "0")}:${String(schedule.startMinute % 60).padStart(2, "0")}–${String(Math.floor(schedule.endMinute / 60)).padStart(2, "0")}:${String(schedule.endMinute % 60).padStart(2, "0")}`,
    range: `${schedule.recurrenceStartsOn.toLocaleDateString("es-CO")} – ${schedule.recurrenceEndsOn.toLocaleDateString("es-CO")}`,
    modality: schedule.modality,
    location: schedule.locationLabel ?? "",
    status: schedule.status,
  }));
  const accessLabel = hasVicerrectorRead
    ? "Consulta agregada de vicerrectoría"
    : facultyIds.length
      ? "Consulta de la facultad asignada"
      : "Consulta de los programas asignados";
  const academicModule = findAcademicModule("planeaia")!;
  return (
    <DashboardLayout
      userName={session.user.name ?? session.user.email ?? "Usuario"}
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
              <p className="eyebrow">PlaneaIA · Programación</p>
              <h1>Consulta de horarios</h1>
              <p>
                IES activa:{" "}
                {context.activeInstitution.localNameOverride ??
                  context.activeInstitution.officialName}
                . La consulta conserva el alcance de tu responsabilidad.
              </p>
            </div>
          </div>
        </section>
        <PlaneaIAProgramacionTable rows={rows} accessLabel={accessLabel} />
      </main>
    </DashboardLayout>
  );
}
