"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";

type Course = {
  id: number;
  code: string | null;
  name: string;
  termNumber: number;
};
type Teacher = {
  id: number;
  label: string;
  identification: string;
  email: string;
};
type Space = {
  id: number;
  name: string;
  type: string;
  capacity: number | null;
  locationLabel: string | null;
};
type WeeklySchedule = {
  id: number;
  courseId: number;
  teacherId: number | null;
  spaceId: number | null;
  dayOfWeek: number;
  startMinute: number;
  endMinute: number;
  courseLabel: string;
  teacherLabel: string;
  teacherIdentification: string;
  teacherEmail: string;
  groupCode: string | null;
  locationLabel: string | null;
  resourceLabel: string | null;
  sessionLink: string | null;
  modality: string;
  status: "DRAFT" | "PUBLISHED";
};
type Slot = {
  date: string;
  dayOfWeek: number;
  startMinute: number;
  endMinute: number;
};
type ScheduleBlock = {
  key: string;
  startMinute: number;
  endMinute: number;
  schedules: WeeklySchedule[];
  laneIndex: number;
  laneCount: number;
  tone: "violet" | "cyan" | "amber" | "rose";
};
type SlotOptions = {
  teachers: Teacher[];
  spaceIds: number[];
  conflicts: string[];
};

const dayLabels = [
  "",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
];
const shortDayLabels = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const gridStart = 6 * 60;
const gridEnd = 22 * 60;
const hourHeight = 4;

function parseDate(value: string) {
  return new Date(`${value}T12:00:00`);
}
function addDays(value: Date, amount: number) {
  const next = new Date(value);
  next.setDate(next.getDate() + amount);
  return next;
}
function dayOfWeek(value: Date) {
  return ((value.getDay() + 6) % 7) + 1;
}
function clock(minute: number) {
  return `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
}
function courseLabel(course: Course) {
  return `${course.code || "Sin código"} · ${course.name} · Semestre ${course.termNumber}`;
}
function inputTime(minute: number) {
  return `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
}
function minuteValue(value: string) {
  const [hour, minute] = value.split(":").map(Number);
  return hour * 60 + minute;
}
function firstPeriodDateForDay(
  day: number,
  period: { startsOn: string; endsOn: string },
) {
  const start = parseDate(period.startsOn);
  for (let index = 0; index < 7; index += 1) {
    const candidate = addDays(start, index);
    if (
      dayOfWeek(candidate) === day &&
      candidate.toISOString().slice(0, 10) >= period.startsOn &&
      candidate.toISOString().slice(0, 10) <= period.endsOn
    )
      return candidate.toISOString().slice(0, 10);
  }
  return null;
}

function groupDaySchedules(daySchedules: WeeklySchedule[]) {
  const grouped = new Map<string, WeeklySchedule[]>();
  daySchedules.forEach((schedule) => {
    const key = `${schedule.startMinute}-${schedule.endMinute}`;
    grouped.set(key, [...(grouped.get(key) ?? []), schedule]);
  });
  const sorted = Array.from(grouped.entries())
    .map(([key, schedules]) => ({
      key,
      startMinute: schedules[0].startMinute,
      endMinute: schedules[0].endMinute,
      schedules: schedules.sort((left, right) => left.id - right.id),
    }))
    .sort(
      (left, right) =>
        left.startMinute - right.startMinute ||
        left.endMinute - right.endMinute,
    );
  const positioned: ScheduleBlock[] = [];
  let cluster: typeof sorted = [];
  let clusterEnd = -1;

  function flushCluster() {
    if (!cluster.length) return;
    const laneEnds: number[] = [];
    const clusterPositions = cluster.map((block) => {
      let laneIndex = laneEnds.findIndex(
        (endMinute) => endMinute <= block.startMinute,
      );
      if (laneIndex === -1) {
        laneIndex = laneEnds.length;
        laneEnds.push(block.endMinute);
      } else laneEnds[laneIndex] = block.endMinute;
      return { block, laneIndex };
    });
    positioned.push(
      ...clusterPositions.map(({ block, laneIndex }, index) => ({
        ...block,
        laneIndex,
        laneCount: laneEnds.length,
        tone: (["violet", "cyan", "amber", "rose"] as const)[index % 4],
      })),
    );
    cluster = [];
    clusterEnd = -1;
  }

  sorted.forEach((block) => {
    if (cluster.length && block.startMinute >= clusterEnd) flushCluster();
    cluster.push(block);
    clusterEnd = Math.max(clusterEnd, block.endMinute);
  });
  flushCluster();
  return positioned;
}

export function PlaneaIAWeeklySchedulePlanner({
  programId,
  period,
  periods,
  courses,
  teachers,
  spaces,
  schedules,
  canManage,
  findSlotOptions,
  assignSchedule,
  deleteSchedule,
}: {
  programId: number;
  period: { id: number; label: string; startsOn: string; endsOn: string };
  periods: Array<{
    id: number;
    label: string;
    status: "PLANNED" | "OPEN";
  }>;
  courses: Course[];
  teachers: Teacher[];
  spaces: Space[];
  schedules: WeeklySchedule[];
  canManage: boolean;
  findSlotOptions: (form: FormData) => Promise<SlotOptions>;
  assignSchedule: (form: FormData) => Promise<{ id: number }>;
  deleteSchedule: (form: FormData) => Promise<{ ok: boolean }>;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [editingSchedule, setEditingSchedule] = useState<WeeklySchedule | null>(
    null,
  );
  const [courseId, setCourseId] = useState("");
  const [courseQuery, setCourseQuery] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const [availableTeachers, setAvailableTeachers] = useState<Teacher[]>(teachers);
  const [teacherQuery, setTeacherQuery] = useState("");
  const [availableSpaceIds, setAvailableSpaceIds] = useState<number[]>(
    spaces.map((space) => space.id),
  );
  const [buildingFilter, setBuildingFilter] = useState("");
  const [spaceId, setSpaceId] = useState("");
  const [groupCode, setGroupCode] = useState("");
  const [resourceLabel, setResourceLabel] = useState("");
  const [sessionLink, setSessionLink] = useState("");
  const [modality, setModality] = useState("Presencial");
  const [slotConflicts, setSlotConflicts] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [searching, setSearching] = useState(false);
  const [expandedBlockKey, setExpandedBlockKey] = useState<string | null>(null);
  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, index) => index + 1),
    [],
  );
  const hours = useMemo(
    () =>
      Array.from(
        { length: (gridEnd - gridStart) / 60 },
        (_, index) => gridStart + index * 60,
      ),
    [],
  );
  const selectedSpace = spaces.find((space) => String(space.id) === spaceId);
  const buildingOptions = useMemo(
    () =>
      Array.from(
        new Set(
          spaces
            .map((space) => space.locationLabel?.trim())
            .filter((location): location is string => Boolean(location)),
        ),
      ).sort((left, right) => left.localeCompare(right, "es-CO")),
    [spaces],
  );
  const filteredSpaces = useMemo(
    () =>
      spaces.filter(
        (space) =>
          availableSpaceIds.includes(space.id) &&
          (!buildingFilter || space.locationLabel === buildingFilter),
      ),
    [availableSpaceIds, buildingFilter, spaces],
  );
  const isRemoteModality = modality !== "Presencial";
  const selectedCourse = courses.find(
    (course) => String(course.id) === courseId,
  );
  const filteredCourses = useMemo(() => {
    const query = courseQuery.trim().toLocaleLowerCase("es-CO");
    if (!query) return courses;
    return courses.filter((course) =>
      courseLabel(course).toLocaleLowerCase("es-CO").includes(query),
    );
  }, [courseQuery, courses]);
  const filteredTeachers = useMemo(() => {
    const query = teacherQuery.trim().toLocaleLowerCase("es-CO");
    if (!query) return availableTeachers;
    return availableTeachers.filter((teacher) =>
      `${teacher.label} ${teacher.identification} ${teacher.email}`
        .toLocaleLowerCase("es-CO")
        .includes(query),
    );
  }, [availableTeachers, teacherQuery]);
  const dayScheduleBlocksByDay = useMemo(
    () =>
      new Map(
        weekDays.map((day) => [
          day,
          groupDaySchedules(
            schedules.filter((schedule) => schedule.dayOfWeek === day),
          ),
        ]),
      ),
    [schedules, weekDays],
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (modalOpen && !dialog.open) dialog.showModal();
    if (!modalOpen && dialog.open) dialog.close();
  }, [modalOpen]);

  function openSlot(
    selectedDay: number,
    opener: HTMLElement,
    startMinute: number,
    schedule?: WeeklySchedule,
  ) {
    if (!canManage) return;
    const weekday = schedule?.dayOfWeek ?? selectedDay;
    const targetDate = firstPeriodDateForDay(weekday, period);
    if (!targetDate) return;
    openerRef.current = opener;
    setEditingSchedule(schedule ?? null);
    setSlot({
      date: targetDate,
      dayOfWeek: weekday,
      startMinute,
      endMinute: Math.min(startMinute + 60, gridEnd),
    });
    const nextCourseId = schedule ? String(schedule.courseId) : "";
    setCourseId(nextCourseId);
    const nextCourse = courses.find(
      (course) => String(course.id) === nextCourseId,
    );
    setCourseQuery(nextCourse ? courseLabel(nextCourse) : "");
    setTeacherId(schedule?.teacherId ? String(schedule.teacherId) : "");
    setAvailableTeachers(
      schedule?.teacherId
        ? [
            {
              id: schedule.teacherId,
              label: schedule.teacherLabel,
              identification: schedule.teacherIdentification,
              email: schedule.teacherEmail,
            },
          ]
        : teachers,
    );
    setTeacherQuery("");
    setAvailableSpaceIds(spaces.map((space) => space.id));
    setSpaceId(schedule?.spaceId ? String(schedule.spaceId) : "");
    setBuildingFilter(
      schedule?.spaceId
        ? spaces.find((space) => space.id === schedule.spaceId)?.locationLabel ?? ""
        : "",
    );
    setGroupCode(schedule?.groupCode ?? "");
    setResourceLabel(schedule?.resourceLabel ?? "");
    setSessionLink(schedule?.sessionLink ?? "");
    setModality(schedule?.modality ?? "Presencial");
    setSlotConflicts([]);
    setModalOpen(true);
  }

  function closeDialog() {
    if (busy) return;
    setModalOpen(false);
    requestAnimationFrame(() => openerRef.current?.focus());
  }

  async function searchAvailableTeachers() {
    if (!slot) return;
    if (!courseId) {
      await Swal.fire({
        icon: "info",
        title: "Selecciona un curso",
        text: "Elige un curso antes de consultar docentes y espacios.",
      });
      return;
    }
    setSearching(true);
    try {
      const form = new FormData();
      form.set("programId", String(programId));
      form.set("courseId", courseId);
      form.set("academicPeriodId", String(period.id));
      form.set("date", slot.date);
      form.set("dayOfWeek", String(slot.dayOfWeek));
      form.set("startMinute", String(slot.startMinute));
      form.set("endMinute", String(slot.endMinute));
      if (teacherId) form.set("teacherId", teacherId);
      form.set("groupCode", groupCode);
      form.set("spaceId", spaceId);
      form.set("resourceLabel", resourceLabel);
      if (editingSchedule) form.set("scheduleId", String(editingSchedule.id));
      const result = await findSlotOptions(form);
      setAvailableTeachers(result.teachers);
      setAvailableSpaceIds(result.spaceIds);
      if (spaceId && !result.spaceIds.includes(Number(spaceId))) setSpaceId("");
      setTeacherQuery("");
      setTeacherId(result.teachers[0] ? String(result.teachers[0].id) : "");
      setSlotConflicts(result.conflicts);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "No fue posible consultar la disponibilidad.";
      setAvailableTeachers([]);
      await Swal.fire({
        icon: "error",
        title: "No se pudo consultar docentes",
        text: message,
      });
    } finally {
      setSearching(false);
    }
  }

  useEffect(() => {
    if (!modalOpen || !slot || !courseId) return;
    void searchAvailableTeachers();
    // The search is intentionally refreshed only when the scheduling slot or
    // course changes; selecting a teacher must not clear the current choice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalOpen, courseId, slot?.dayOfWeek, slot?.startMinute, slot?.endMinute]);

  async function assign() {
    if (
      !slot ||
      !courseId ||
      (!editingSchedule && !teacherId) ||
      slotConflicts.length
    )
      return;
    setBusy(true);
    try {
      const form = new FormData();
      form.set("programId", String(programId));
      form.set("courseId", courseId);
      form.set("teacherId", teacherId);
      form.set("academicPeriodId", String(period.id));
      form.set("dayOfWeek", String(slot.dayOfWeek));
      form.set("startMinute", String(slot.startMinute));
      form.set("endMinute", String(slot.endMinute));
      form.set("startDate", period.startsOn);
      form.set("endDate", period.endsOn);
      form.set("groupCode", groupCode);
      form.set("spaceId", isRemoteModality ? "" : spaceId);
      form.set(
        "locationLabel",
        isRemoteModality
          ? ""
          : [selectedSpace?.locationLabel, selectedSpace?.name]
              .filter(Boolean)
              .join(" · "),
      );
      form.set("sessionLink", isRemoteModality ? sessionLink : "");
      form.set("resourceLabel", resourceLabel);
      form.set("modality", modality);
      if (editingSchedule) form.set("scheduleId", String(editingSchedule.id));
      await assignSchedule(form);
      setModalOpen(false);
      await Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title: editingSchedule ? "Asignación actualizada" : "Curso asignado",
        text: "La asignación se guardó para todo el período.",
        timer: 2200,
        showConfirmButton: false,
      });
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "No fue posible guardar la programación.";
      await Swal.fire({
        icon: "error",
        title: "No se pudo guardar la asignación",
        text: message,
      });
    } finally {
      setBusy(false);
    }
  }

  async function removeSchedule(schedule = editingSchedule) {
    if (!schedule || busy) return;
    const answer = await Swal.fire({
      icon: "warning",
      title: "¿Eliminar esta asignación?",
      text: "Se quitará del planeador y del calendario del período.",
      showCancelButton: true,
      confirmButtonText: "Eliminar asignación",
      cancelButtonText: "Conservar",
      confirmButtonColor: "#a94335",
    });
    if (!answer.isConfirmed) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.set("scheduleId", String(schedule.id));
      await deleteSchedule(form);
      if (editingSchedule?.id === schedule.id) setModalOpen(false);
      await Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title: "Asignación eliminada",
        timer: 1800,
        showConfirmButton: false,
      });
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "No fue posible eliminar la planificación.";
      await Swal.fire({
        icon: "error",
        title: "No se pudo eliminar la asignación",
        text: message,
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className="planeaia-weekly-schedule"
      aria-labelledby="planeaia-weekly-schedule-title"
    >
      <div className="planeaia-weekly-schedule-heading">
        <div>
          <p className="eyebrow">PlaneaIA · programación semanal</p>
          <h2 id="planeaia-weekly-schedule-title">
            {canManage ? "Horarios de la malla publicada" : "Mi horario semanal"}
          </h2>
          <p>
            {canManage
              ? "Semana genérica. Haz doble clic sobre una franja para buscar docentes disponibles y asignar un curso."
              : "Semana genérica de consulta. Revisa tus cursos, horarios y espacios asignados en el período."}
          </p>
        </div>
        <label className="planeaia-week-period-picker">
          Período académico
          <select
            value={String(period.id)}
            onChange={(event) => {
              const params = new URLSearchParams(window.location.search);
              params.set("academicPeriodId", event.target.value);
              router.push(`${window.location.pathname}?${params.toString()}`);
            }}
          >
            {periods.map((option) => (
              <option value={option.id} key={option.id}>
                {option.label} ·{" "}
                {option.status === "OPEN" ? "En curso" : "Planeado"}
              </option>
            ))}
          </select>
        </label>
      </div>
      {!canManage ? (
        <p className="planeaia-panel-helper">
          Vista de consulta docente. La asignación y los cambios corresponden al director de programa.
        </p>
      ) : null}
      <div
        className="planeaia-week-board"
        role="grid"
        aria-label="Calendario semanal de programación académica"
      >
        <div className="planeaia-week-time-axis" aria-hidden="true">
          <span />
          {hours.map((hour) => (
            <span key={hour}>{clock(hour)}</span>
          ))}
        </div>
        {weekDays.map((day) => {
          const dayScheduleBlocks = dayScheduleBlocksByDay.get(day) ?? [];
          return (
            <div className="planeaia-week-column" role="row" key={day}>
              <div className="planeaia-week-day-header">
                <strong>{shortDayLabels[day - 1]}</strong>
              </div>
              <div className="planeaia-week-slots">
                {hours.map((hour) => (
                  <button
                    type="button"
                    className="planeaia-week-slot"
                    key={hour}
                    onDoubleClick={(event) =>
                      openSlot(day, event.currentTarget, hour)
                    }
                    aria-label={`${dayLabels[day]} ${clock(hour)}${canManage ? ". Doble clic para programar" : ". Franja de consulta"}`}
                  />
                ))}
                {dayScheduleBlocks.map((block) => {
                  const blockInstanceKey = `${period.id}-${day}-${block.key}`;
                  const isExpanded = expandedBlockKey === blockInstanceKey;
                  const isSingle =
                    block.schedules.length === 1 && block.laneCount === 1;
                  const top =
                    ((block.startMinute - gridStart) / 60) * hourHeight;
                  const height = Math.max(
                    ((block.endMinute - block.startMinute) / 60) * hourHeight,
                    2.2,
                  );
                  return (
                    <details
                      className={`planeaia-week-block${isExpanded ? " is-expanded" : ""}${isSingle ? " is-single" : ""}`}
                      data-block-tone={block.tone}
                      open={isExpanded}
                      style={{
                        top: `${top}rem`,
                        height: `${height}rem`,
                        ...(isExpanded
                          ? {}
                          : {
                              left: `calc(${(block.laneIndex / block.laneCount) * 100}% + 0.18rem)`,
                              width: `calc(${100 / block.laneCount}% - 0.36rem)`,
                            }),
                        zIndex: isExpanded ? 10 : 2,
                      }}
                      key={blockInstanceKey}
                    >
                      <summary
                        onClick={(event) => {
                          event.preventDefault();
                          setExpandedBlockKey(isExpanded ? null : blockInstanceKey);
                        }}
                      >
                        <strong className="planeaia-week-block-label">
                          Bloque {clock(block.startMinute)}–
                          {clock(block.endMinute)}
                        </strong>
                      </summary>
                      <div className="planeaia-week-block-courses">
                        {block.schedules.map((schedule) => (
                          <div
                            className="planeaia-week-block-course"
                            key={schedule.id}
                            role="group"
                            tabIndex={0}
                            title={`${schedule.courseLabel} · ${schedule.teacherLabel}`}
                            onDoubleClick={(event) =>
                              openSlot(
                                day,
                                event.currentTarget,
                                schedule.startMinute,
                                schedule,
                              )
                            }
                            onKeyDown={(event) => {
                              if (event.key === "Enter")
                                openSlot(
                                  day,
                                  event.currentTarget,
                                  schedule.startMinute,
                                  schedule,
                                );
                            }}
                          >
                            <span className="planeaia-week-block-course-info">
                              <strong>{schedule.courseLabel}</strong>
                              <small>{schedule.teacherLabel}</small>
                              <small>
                                {schedule.locationLabel ?? "Sin espacio"}
                              </small>
                            </span>
                            {canManage ? (
                              <button
                                type="button"
                                className="planeaia-week-event-remove"
                                aria-label={`Eliminar asignación de ${schedule.courseLabel}`}
                                title="Eliminar asignación"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  void removeSchedule(schedule);
                                }}
                              >
                                ×
                              </button>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    </details>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <p className="planeaia-calendar-legend">
        <span>
          <i data-category="sesion" /> Publicado
        </span>
        <span>
          <i data-category="disponibilidad" /> Borrador
        </span>
        <span>
          La validación de conflictos se realiza al consultar y guardar.
        </span>
      </p>
      <dialog
        ref={dialogRef}
        className="planeaia-weekly-schedule-dialog"
        aria-labelledby="planeaia-weekly-dialog-title"
        onCancel={(event) => {
          event.preventDefault();
          closeDialog();
        }}
      >
        {slot ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void assign();
            }}
          >
            <div className="planeaia-dialog-heading">
              <div>
                <p className="eyebrow">
                  {editingSchedule
                    ? "Editar asignación semanal"
                    : "Nueva asignación semanal"}
                </p>
                <h2 id="planeaia-weekly-dialog-title">
                  {editingSchedule
                    ? "Editar curso programado"
                    : "Buscar disponibilidad"}
                </h2>
                <p>
                  {dayLabels[slot.dayOfWeek]} · {clock(slot.startMinute)}–
                  {clock(slot.endMinute)} · Se repetirá durante todo el período.
                </p>
              </div>
              <button
                className="planeaia-dialog-close"
                type="button"
                onClick={closeDialog}
                aria-label="Cerrar modal"
              >
                ×
              </button>
            </div>
            <div className="planeaia-dialog-layout">
              <div className="planeaia-dialog-fields">
                <div className="planeaia-course-picker planeaia-wide-field">
                  Curso de la malla publicada
                  <input
                    type="search"
                    role="combobox"
                    aria-controls="planeaia-course-listbox"
                    aria-expanded="true"
                    value={courseQuery}
                    onChange={(event) => {
                      setCourseQuery(event.target.value);
                      setCourseId("");
                      setTeacherId("");
                    }}
                    placeholder="Escriba el nombre o código del curso"
                    required
                  />
                  <div
                    id="planeaia-course-listbox"
                    className="planeaia-course-listbox"
                    role="listbox"
                    aria-label="Cursos de la malla publicada"
                  >
                    {filteredCourses.map((course) => {
                      const selected = courseId === String(course.id);
                      return (
                        <div
                          className={`planeaia-course-option${selected ? " is-selected" : ""}`}
                          key={course.id}
                          role="option"
                          aria-selected={selected}
                          tabIndex={0}
                          onClick={() => {
                            setCourseId(String(course.id));
                            setCourseQuery(courseLabel(course));
                          }}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              setCourseId(String(course.id));
                              setCourseQuery(courseLabel(course));
                            }
                          }}
                        >
                          <strong>{course.code || "Sin código"}</strong>
                          <span>{course.name}</span>
                          <small>Semestre {course.termNumber}</small>
                        </div>
                      );
                    })}
                    {!filteredCourses.length ? (
                      <p className="planeaia-readonly-empty">
                        No hay cursos que coincidan con la búsqueda.
                      </p>
                    ) : null}
                  </div>
                </div>
                <label>
                  Hora inicial
                  <input
                    type="time"
                    value={inputTime(slot.startMinute)}
                    onChange={(event) =>
                      setSlot({
                        ...slot,
                        startMinute: minuteValue(event.target.value),
                      })
                    }
                    required
                  />
                </label>
                <label>
                  Hora final
                  <input
                    type="time"
                    value={inputTime(slot.endMinute)}
                    onChange={(event) =>
                      setSlot({
                        ...slot,
                        endMinute: minuteValue(event.target.value),
                      })
                    }
                    required
                  />
                </label>
                <label>
                  Grupo
                  <input
                    value={groupCode}
                    onChange={(event) => setGroupCode(event.target.value)}
                    placeholder="Ej. 01"
                  />
                </label>
                <label>
                  Modalidad
                  <select
                    value={modality}
                    onChange={(event) => {
                      const nextModality = event.target.value;
                      setModality(nextModality);
                      if (nextModality === "Presencial") {
                        setSessionLink("");
                      } else {
                        setBuildingFilter("");
                        setSpaceId("");
                      }
                    }}
                  >
                    <option>Presencial</option>
                    <option>Remota</option>
                    <option>Virtual</option>
                    <option>Híbrida</option>
                  </select>
                </label>
                {isRemoteModality ? (
                  <label className="planeaia-wide-field">
                    Enlace de la sesión
                    <input
                      type="url"
                      value={sessionLink}
                      onChange={(event) => setSessionLink(event.target.value)}
                      placeholder="https://..."
                      required
                    />
                    <small>Usa el enlace de Meet, Teams, Zoom u otra plataforma institucional.</small>
                  </label>
                ) : (
                  <div className="planeaia-space-location-fields planeaia-wide-field">
                    <label>
                      Edificio
                      <select
                        value={buildingFilter}
                        onChange={(event) => {
                          const nextBuilding = event.target.value;
                          setBuildingFilter(nextBuilding);
                          if (
                            spaceId &&
                            !spaces.some(
                              (space) =>
                                space.id === Number(spaceId) &&
                                space.locationLabel === nextBuilding,
                            )
                          )
                            setSpaceId("");
                        }}
                        required
                      >
                        <option value="">Selecciona un edificio</option>
                        {buildingOptions.map((building) => (
                          <option value={building} key={building}>
                            {building}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Espacio
                      <select
                        value={spaceId}
                        onChange={(event) => setSpaceId(event.target.value)}
                        required
                        disabled={!buildingFilter}
                      >
                        <option value="">
                          {buildingFilter
                            ? "Selecciona un aula o laboratorio"
                            : "Primero selecciona un edificio"}
                        </option>
                        {filteredSpaces.map((space) => (
                          <option value={space.id} key={space.id}>
                            {space.name}
                            {space.capacity ? ` · ${space.capacity} cupos` : ""}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}
              </div>
              <section
                className="planeaia-teacher-picker"
                aria-labelledby="planeaia-teacher-picker-title"
              >
                <div className="planeaia-teacher-picker-heading">
                  <div>
                    <h3 id="planeaia-teacher-picker-title">
                      Docente disponible
                    </h3>
                    <p>Filtra y selecciona un docente para esta franja.</p>
                  </div>
                </div>
                <label className="planeaia-teacher-search">
                  Buscar docente
                  <input
                    type="search"
                    role="searchbox"
                    value={teacherQuery}
                    onChange={(event) => setTeacherQuery(event.target.value)}
                    placeholder="Nombre, identificación o correo"
                  />
                </label>
                <div
                  className="planeaia-teacher-listbox"
                  role="listbox"
                  aria-label="Docentes disponibles para la franja"
                >
                  {filteredTeachers.map((teacher) => {
                    const selected = teacherId === String(teacher.id);
                    return (
                      <div
                        id={`planeaia-teacher-option-${teacher.id}`}
                        className={`planeaia-teacher-option${selected ? " is-selected" : ""}`}
                        key={teacher.id}
                        role="option"
                        aria-selected={selected}
                        tabIndex={0}
                        onClick={() => setTeacherId(String(teacher.id))}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            setTeacherId(String(teacher.id));
                          }
                        }}
                      >
                        <span
                          className="planeaia-teacher-option-radio"
                          aria-hidden="true"
                        >
                          {selected ? "●" : ""}
                        </span>
                        <span className="planeaia-teacher-option-info">
                          <strong>{teacher.label}</strong>
                          <small>
                            {teacher.identification} · {teacher.email}
                          </small>
                        </span>
                      </div>
                    );
                  })}
                  {!filteredTeachers.length ? (
                    <p className="planeaia-readonly-empty">
                      No hay docentes disponibles con ese criterio.
                    </p>
                  ) : null}
                </div>
                <p className="planeaia-teacher-search-status" role="status" aria-live="polite">
                  {searching
                    ? "Buscando docentes disponibles…"
                    : courseId
                      ? filteredTeachers.length
                        ? "Docentes disponibles para la franja."
                        : "No hay docentes disponibles para la franja."
                      : "Selecciona un curso para consultar docentes disponibles."}
                </p>
              </section>
            </div>
            {slotConflicts.length ? (
              <div className="planeaia-form-error" role="alert">
                <strong>Conflictos detectados</strong>
                {slotConflicts.map((conflict) => (
                  <p key={conflict}>{conflict}</p>
                ))}
              </div>
            ) : null}
            <div className="planeaia-dialog-actions">
              {editingSchedule && teacherId ? (
                <button
                  type="button"
                  className="button button-danger"
                  onClick={() => setTeacherId("")}
                  disabled={busy || searching}
                >
                  Desasignar docente
                </button>
              ) : null}
              <button
                type="button"
                className="button button-secondary"
                onClick={closeDialog}
                disabled={busy}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="button"
                disabled={
                  busy ||
                  searching ||
                  (!editingSchedule && !teacherId) ||
                  !selectedCourse ||
                  slotConflicts.length > 0
                }
              >
                {busy
                  ? "Guardando…"
                  : editingSchedule
                    ? "Guardar cambios"
                    : "Guardar programación"}
              </button>
              {editingSchedule ? (
                <button
                  type="button"
                  className="button button-danger"
                  onClick={() => void removeSchedule()}
                  disabled={busy || searching}
                >
                  Eliminar planificación
                </button>
              ) : null}
            </div>
          </form>
        ) : null}
      </dialog>
    </section>
  );
}
