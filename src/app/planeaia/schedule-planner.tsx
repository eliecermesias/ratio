"use client";

import { useMemo, useState } from "react";

type Course = {
  id: number;
  code: string | null;
  name: string;
  termNumber: number;
};
type Teacher = { id: number; label: string };
type Space = {
  id: number;
  name: string;
  type:
    | "CLASSROOM"
    | "LABORATORY"
    | "SPORTS"
    | "COURT"
    | "POOL"
    | "GYM"
    | "AUDITORIUM"
    | "MUSIC";
  capacity: number | null;
};
type Candidate = {
  occurrenceDate: string;
  dayOfWeek: number;
  startMinute: number;
  endMinute: number;
};

const weekdays = [
  "",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
];
const spaceTypeLabels: Record<Space["type"], string> = {
  CLASSROOM: "Aula",
  LABORATORY: "Laboratorio",
  SPORTS: "Espacio deportivo",
  COURT: "Cancha",
  POOL: "Piscina",
  GYM: "Gimnasio",
  AUDITORIUM: "Auditorio",
  MUSIC: "Música",
};
const clock = (minute: number) =>
  `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
const dateLabel = (value: string) =>
  new Date(`${value}T12:00:00`).toLocaleDateString("es-CO");

export function PlaneaIASchedulePlanner({
  programId,
  period,
  courses,
  teachers,
  spaces,
  canManage,
  findCandidates,
  assignSchedule,
}: {
  programId: number;
  period: { id: number; label: string; startsOn: string; endsOn: string };
  courses: Course[];
  teachers: Teacher[];
  spaces: Space[];
  canManage: boolean;
  findCandidates: (form: FormData) => Promise<Candidate[]>;
  assignSchedule: (form: FormData) => Promise<{ id: number }>;
}) {
  const [courseId, setCourseId] = useState(
    courses[0] ? String(courses[0].id) : "",
  );
  const [teacherId, setTeacherId] = useState(
    teachers[0] ? String(teachers[0].id) : "",
  );
  const [spaceId, setSpaceId] = useState("");
  const [groupCode, setGroupCode] = useState("");
  const [startDate, setStartDate] = useState(period.startsOn);
  const [endDate, setEndDate] = useState(period.endsOn);
  const [duration, setDuration] = useState("120");
  const [modality, setModality] = useState("Presencial");
  const [resourceLabel, setResourceLabel] = useState("");
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [selected, setSelected] = useState<Candidate | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const selectedSpace = spaces.find((space) => String(space.id) === spaceId);
  const activeCandidates = useMemo(() => candidates.slice(0, 24), [candidates]);
  async function search() {
    setBusy(true);
    setMessage("");
    setSelected(null);
    try {
      const form = new FormData();
      form.set("programId", String(programId));
      form.set("courseId", courseId);
      form.set("teacherId", teacherId);
      form.set("academicPeriodId", String(period.id));
      form.set("durationMinutes", duration);
      form.set("startDate", startDate);
      form.set("endDate", endDate);
      form.set("groupCode", groupCode);
      form.set("spaceId", spaceId);
      form.set("locationLabel", selectedSpace?.name ?? "");
      form.set("resourceLabel", resourceLabel);
      const result = await findCandidates(form);
      setCandidates(result);
      setMessage(
        result.length
          ? `${result.length} franjas compatibles encontradas.`
          : "No hay franjas compatibles para este rango.",
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "No fue posible consultar franjas.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function assign() {
    if (!selected) return;
    setBusy(true);
    setMessage("");
    try {
      const form = new FormData();
      form.set("programId", String(programId));
      form.set("courseId", courseId);
      form.set("teacherId", teacherId);
      form.set("academicPeriodId", String(period.id));
      form.set("dayOfWeek", String(selected.dayOfWeek));
      form.set("startMinute", String(selected.startMinute));
      form.set("endMinute", String(selected.endMinute));
      form.set("startDate", startDate);
      form.set("endDate", endDate);
      form.set("groupCode", groupCode);
      form.set("spaceId", spaceId);
      form.set("locationLabel", selectedSpace?.name ?? "");
      form.set("resourceLabel", resourceLabel);
      form.set("modality", modality);
      await assignSchedule(form);
      setMessage("Curso programado como borrador. Dirección debe publicarlo.");
      setSelected(null);
      setCandidates([]);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "No fue posible programar el curso.",
      );
    } finally {
      setBusy(false);
    }
  }
  if (!canManage)
    return (
      <section
        className="planeaia-schedule-planner"
        aria-labelledby="planeaia-schedule-planner-title"
      >
        <div className="planeaia-planning-heading">
          <div>
            <p className="eyebrow">PlaneaIA · programación</p>
            <h2 id="planeaia-schedule-planner-title">
              Cursos de la malla publicada
            </h2>
            <p>
              La programación está disponible para consulta. La asignación y
              publicación corresponden al director de programa.
            </p>
          </div>
        </div>
      </section>
    );
  return (
    <section
      className="planeaia-schedule-planner"
      aria-labelledby="planeaia-schedule-planner-title"
    >
      <div className="planeaia-planning-heading">
        <div>
          <p className="eyebrow">PlaneaIA · calendario académico</p>
          <h2 id="planeaia-schedule-planner-title">
            Programar cursos de la malla publicada
          </h2>
          <p>
            {period.label}. Se muestran únicamente cursos de la malla vigente y
            docentes con disponibilidad configurada.
          </p>
        </div>
        <span className="planeaia-source-badge">
          Fuente: CurricIA publicada
        </span>
      </div>
      {!courses.length || !teachers.length ? (
        <div className="planeaia-readonly-empty" role="status">
          <strong>
            {!courses.length
              ? "La malla publicada no tiene cursos."
              : "No hay docentes con disponibilidad para este período."}
          </strong>
          <p>Configura la disponibilidad docente antes de buscar una franja.</p>
        </div>
      ) : (
        <div className="planeaia-schedule-planner-grid">
          <div className="planeaia-schedule-form">
            <label>
              Curso publicado
              <select
                value={courseId}
                onChange={(event) => setCourseId(event.target.value)}
              >
                {courses.map((course) => (
                  <option value={course.id} key={course.id}>
                    {course.code || "Sin código"} · {course.name} · Período{" "}
                    {course.termNumber}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Docente con disponibilidad
              <select
                value={teacherId}
                onChange={(event) => setTeacherId(event.target.value)}
              >
                {teachers.map((teacher) => (
                  <option value={teacher.id} key={teacher.id}>
                    {teacher.label}
                  </option>
                ))}
              </select>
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
              Espacio
              <select
                value={spaceId}
                onChange={(event) => setSpaceId(event.target.value)}
              >
                <option value="">Sin espacio seleccionado</option>
                {spaces.map((space) => (
                  <option value={space.id} key={space.id}>
                    {space.name} · {spaceTypeLabels[space.type]}
                    {space.capacity ? ` · ${space.capacity} cupos` : ""}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Desde
              <input
                type="date"
                value={startDate}
                min={period.startsOn}
                max={period.endsOn}
                onChange={(event) => setStartDate(event.target.value)}
              />
            </label>
            <label>
              Hasta
              <input
                type="date"
                value={endDate}
                min={period.startsOn}
                max={period.endsOn}
                onChange={(event) => setEndDate(event.target.value)}
              />
            </label>
            <label>
              Duración
              <select
                value={duration}
                onChange={(event) => setDuration(event.target.value)}
              >
                <option value="60">60 minutos</option>
                <option value="90">90 minutos</option>
                <option value="120">120 minutos</option>
                <option value="180">180 minutos</option>
              </select>
            </label>
            <label>
              Modalidad
              <select
                value={modality}
                onChange={(event) => setModality(event.target.value)}
              >
                <option>Presencial</option>
                <option>Virtual</option>
                <option>Híbrida</option>
              </select>
            </label>
            <label className="planeaia-field-wide">
              Recurso principal
              <input
                value={resourceLabel}
                onChange={(event) => setResourceLabel(event.target.value)}
                placeholder="Software, instrumento o elemento audiovisual"
              />
            </label>
            <button
              type="button"
              className="button button-primary planeaia-field-wide"
              disabled={busy || !courseId || !teacherId}
              onClick={() => void search()}
            >
              {busy ? "Consultando…" : "Buscar franjas compatibles"}
            </button>
          </div>
          <div className="planeaia-candidate-panel">
            <h3>Franjas compatibles</h3>
            <p className="planeaia-panel-helper">
              La búsqueda cruza la disponibilidad del docente, conflictos de
              grupo, espacio y recurso.
            </p>
            {activeCandidates.length ? (
              <div className="planeaia-candidate-list">
                {activeCandidates.map((candidate) => (
                  <button
                    type="button"
                    key={`${candidate.occurrenceDate}-${candidate.startMinute}`}
                    className={`planeaia-candidate ${selected === candidate ? "is-selected" : ""}`}
                    onClick={() => setSelected(candidate)}
                  >
                    <strong>{weekdays[candidate.dayOfWeek]}</strong>
                    <span>
                      {dateLabel(candidate.occurrenceDate)} ·{" "}
                      {clock(candidate.startMinute)}–
                      {clock(candidate.endMinute)}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="planeaia-readonly-empty">
                Busca una franja para seleccionar el horario.
              </div>
            )}
            {selected ? (
              <div className="planeaia-selected-candidate">
                <strong>Franja seleccionada</strong>
                <span>
                  {weekdays[selected.dayOfWeek]} ·{" "}
                  {dateLabel(selected.occurrenceDate)} ·{" "}
                  {clock(selected.startMinute)}–{clock(selected.endMinute)}
                </span>
                <button
                  type="button"
                  className="button button-primary"
                  disabled={busy}
                  onClick={() => void assign()}
                >
                  Guardar programación
                </button>
              </div>
            ) : null}
          </div>
        </div>
      )}
      {message ? (
        <p className="planeaia-feedback" role="status">
          {message}
        </p>
      ) : null}
    </section>
  );
}
