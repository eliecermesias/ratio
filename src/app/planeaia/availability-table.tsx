"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  ArchiveBoxIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  CalendarDaysIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PencilSquareIcon,
  PlusIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import {
  confirmTableDelete,
  notifyTableError,
  notifyTableSaved,
} from "@/components/sweet-alert-feedback";

type AvailabilityRow = {
  id: number;
  teacherId: number;
  teacher: string;
  teacherEmail: string;
  period: string;
  periodId: number;
  dayOfWeek: number;
  startMinute: number;
  endMinute: number;
  startsOn: string;
  endsOn: string;
  timeZone: string;
  dedicationType: "TC" | "MT" | "HC";
  status: string;
};
type PeriodOption = {
  id: number;
  label: string;
  startsOn: string;
  endsOn: string;
};
type TeacherOption = { id: number; label: string };
type ShiftKey = "morning" | "afternoon" | "night";
type ShiftDefinition = {
  key: ShiftKey;
  label: string;
  range: string;
  startTime: string;
  endTime: string;
};
type DaySchedule = {
  dayOfWeek: number;
  label: string;
  slots: Array<ShiftDefinition & { enabled: boolean }>;
};
type AvailabilityGroup = {
  key: string;
  teacherId: number;
  teacher: string;
  teacherEmail: string;
  period: string;
  periodId: number;
  status: string;
  dedicationType: "TC" | "MT" | "HC";
  rules: AvailabilityRow[];
};
type AvailabilitySortKey = "teacher" | "period" | "status";

const days = [
  "",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
];
const shifts: ShiftDefinition[] = [
  {
    key: "morning",
    label: "Mañana",
    range: "06:00–13:00",
    startTime: "06:00",
    endTime: "13:00",
  },
  {
    key: "afternoon",
    label: "Tarde",
    range: "13:00–18:00",
    startTime: "13:00",
    endTime: "18:00",
  },
  {
    key: "night",
    label: "Noche",
    range: "18:00–22:00",
    startTime: "18:00",
    endTime: "22:00",
  },
];
const datePattern = "[0-9]{2}/[0-9]{2}/[0-9]{4}";
const dedicationLabels = {
  TC: "TC · Tiempo completo",
  MT: "MT · Medio tiempo",
  HC: "HC · Hora cátedra",
} as const;
const dedicationOptionLabels = {
  TC: "TC - Tiempo Completo",
  MT: "MT - Medio Tiempo",
  HC: "HC - Hora Cátedra",
} as const;

function clock(minute: number) {
  return `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
}
function toMinutes(value: string) {
  const [hour, minute] = value.split(":").map(Number);
  return hour * 60 + minute;
}
function displayDate(value: string) {
  const [year, month, day] = value.split("-");
  return year && month && day ? `${day}/${month}/${year}` : "";
}
function rowShift(row: AvailabilityRow) {
  return (
    shifts.find(
      (shift) =>
        row.startMinute >= toMinutes(shift.startTime) &&
        row.endMinute <= toMinutes(shift.endTime),
    ) ?? shifts[0]
  );
}
function baseSchedules(row?: AvailabilityRow | null): DaySchedule[] {
  const selectedShift = row ? rowShift(row) : shifts[0];
  return days.slice(1).map((label, index) => {
    const dayOfWeek = index + 1;
    return {
      dayOfWeek,
      label,
      slots: shifts.map((shift) => ({
        ...shift,
        enabled: Boolean(
          row &&
          row.dayOfWeek === dayOfWeek &&
          selectedShift.key === shift.key &&
          !(dayOfWeek === 7 && shift.key === "night"),
        ),
        startTime:
          row && row.dayOfWeek === dayOfWeek && selectedShift.key === shift.key
            ? clock(row.startMinute)
            : shift.startTime,
        endTime:
          row && row.dayOfWeek === dayOfWeek && selectedShift.key === shift.key
            ? clock(row.endMinute)
            : shift.endTime,
      })),
    };
  });
}

export function PlaneaIAAvailabilityTable({
  rows,
  periods,
  teachers,
  selectedPeriodId,
  currentTeacherId,
  canManageAnyTeacher,
  saveAvailability,
  archiveAvailability,
  deleteAvailability,
}: {
  rows: AvailabilityRow[];
  periods: PeriodOption[];
  teachers: TeacherOption[];
  selectedPeriodId?: number;
  currentTeacherId: number;
  canManageAnyTeacher: boolean;
  saveAvailability: (formData: FormData) => Promise<void>;
  archiveAvailability: (formData: FormData) => Promise<void>;
  deleteAvailability: (formData: FormData) => Promise<void>;
}) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<AvailabilitySortKey>("teacher");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [editing, setEditing] = useState<AvailabilityRow | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [teacherId, setTeacherId] = useState(currentTeacherId);
  const [teacherSearch, setTeacherSearch] = useState("");
  const [dedicationType, setDedicationType] = useState<"TC" | "MT" | "HC">(
    "HC",
  );
  const [modalPeriodId, setModalPeriodId] = useState<number | undefined>(
    selectedPeriodId ?? periods[0]?.id,
  );
  const [schedules, setSchedules] = useState<DaySchedule[]>(baseSchedules());
  const [customDates, setCustomDates] = useState(false);
  const [dateRange, setDateRange] = useState({ startsOn: "", endsOn: "" });
  const [timeZone, setTimeZone] = useState("America/Bogota");
  const [details, setDetails] = useState<AvailabilityGroup | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const detailsDialogRef = useRef<HTMLDialogElement>(null);
  const defaultPeriod =
    periods.find(
      (period) => period.id === (modalPeriodId ?? selectedPeriodId),
    ) ?? periods[0];
  const currentTeacher = teachers.find(
    (teacher) => teacher.id === currentTeacherId,
  );
  const availabilityGroups = useMemo(() => {
    const grouped = new Map<string, AvailabilityGroup>();
    rows.forEach((row) => {
      const key = `${row.teacherId}-${row.periodId}`;
      const current = grouped.get(key);
      if (current) {
        current.rules.push(row);
        if (row.status === "ACTIVE") current.status = "ACTIVE";
      } else
        grouped.set(key, {
          key,
          teacherId: row.teacherId,
          teacher: row.teacher,
          teacherEmail: row.teacherEmail,
          period: row.period,
          periodId: row.periodId,
          status: row.status,
          dedicationType: row.dedicationType,
          rules: [row],
        });
    });
    return Array.from(grouped.values());
  }, [rows]);
  const visibleGroups = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("es-CO");
    if (!normalized) return availabilityGroups;
    return availabilityGroups.filter((group) =>
      `${group.teacher} ${group.period} ${group.rules.map((row) => `${days[row.dayOfWeek] ?? ""} ${clock(row.startMinute)} ${clock(row.endMinute)}`).join(" ")}`
        .toLocaleLowerCase("es-CO")
        .includes(normalized),
    );
  }, [availabilityGroups, query]);
  const sortedGroups = useMemo(() => {
    const direction = sortDirection === "asc" ? 1 : -1;
    return [...visibleGroups].sort((left, right) => {
      const leftValue =
        sortKey === "status"
          ? left.status === "ACTIVE"
            ? "Activa"
            : "Archivada"
          : left[sortKey];
      const rightValue =
        sortKey === "status"
          ? right.status === "ACTIVE"
            ? "Activa"
            : "Archivada"
          : right[sortKey];
      return leftValue.localeCompare(rightValue, "es-CO", {
        numeric: true,
        sensitivity: "base",
      }) * direction;
    });
  }, [sortDirection, sortKey, visibleGroups]);
  const pageCount = Math.max(1, Math.ceil(sortedGroups.length / pageSize));
  const pagedGroups = useMemo(
    () => sortedGroups.slice((page - 1) * pageSize, page * pageSize),
    [page, pageSize, sortedGroups],
  );
  const serializedSchedules = JSON.stringify(
    schedules.flatMap((day) =>
      day.slots
        .filter((slot) => slot.enabled)
        .map((slot) => ({
          dayOfWeek: day.dayOfWeek,
          shiftKey: slot.key,
          startTime: slot.startTime,
          endTime: slot.endTime,
        })),
    ),
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (dialogOpen && !dialog.open) dialog.showModal();
    if (!dialogOpen && dialog.open) dialog.close();
  }, [dialogOpen]);
  useEffect(() => {
    const dialog = detailsDialogRef.current;
    if (!dialog) return;
    if (detailsOpen && !dialog.open) dialog.showModal();
    if (!detailsOpen && dialog.open) dialog.close();
  }, [detailsOpen]);
  useEffect(() => {
    setPage(1);
  }, [pageSize, query, sortDirection, sortKey]);
  useEffect(() => {
    setPage((current) => Math.min(current, pageCount));
  }, [pageCount]);

  function setInitialDateRange(
    period: PeriodOption | undefined,
    row?: AvailabilityRow | null,
  ) {
    setDateRange({
      startsOn: displayDate(row?.startsOn ?? period?.startsOn ?? ""),
      endsOn: displayDate(row?.endsOn ?? period?.endsOn ?? ""),
    });
  }
  function openCreate() {
    const periodId = selectedPeriodId ?? periods[0]?.id;
    const period = periods.find((item) => item.id === periodId) ?? periods[0];
    setEditing(null);
    setError("");
    setTeacherId(currentTeacherId);
    setTeacherSearch(currentTeacher?.label ?? "");
    setDedicationType("HC");
    setModalPeriodId(period?.id);
    setSchedules(baseSchedules());
    setCustomDates(false);
    setInitialDateRange(period);
    setTimeZone("America/Bogota");
    setDialogOpen(true);
  }
  function openEdit(row: AvailabilityRow) {
    const period =
      periods.find((item) => item.id === row.periodId) ?? periods[0];
    const samePeriodDates = Boolean(
      period &&
      row.startsOn === period.startsOn &&
      row.endsOn === period.endsOn,
    );
    setEditing(row);
    setError("");
    setTeacherId(row.teacherId);
    setTeacherSearch(row.teacher);
    setDedicationType(row.dedicationType);
    setModalPeriodId(row.periodId);
    setSchedules(baseSchedules(row));
    setCustomDates(!samePeriodDates);
    setInitialDateRange(period, row);
    setTimeZone(row.timeZone);
    setDialogOpen(true);
  }
  function close() {
    if (!saving) setDialogOpen(false);
  }
  function openDetails(group: AvailabilityGroup) {
    setDetails(group);
    setDetailsOpen(true);
  }
  function closeDetails() {
    setDetailsOpen(false);
    setDetails(null);
  }
  function changePeriod(value: number) {
    setModalPeriodId(value);
    if (!customDates)
      setInitialDateRange(periods.find((period) => period.id === value));
  }
  function toggleCustomDates(enabled: boolean) {
    setCustomDates(enabled);
    if (!enabled) setInitialDateRange(defaultPeriod);
  }
  function updateSlot(
    dayOfWeek: number,
    key: ShiftKey,
    patch: Partial<DaySchedule["slots"][number]>,
  ) {
    if (dayOfWeek === 7 && key === "night" && patch.enabled) return;
    setSchedules((current) =>
      current.map((day) =>
        day.dayOfWeek === dayOfWeek
          ? {
              ...day,
              slots: day.slots.map((slot) =>
                slot.key === key ? { ...slot, ...patch } : slot,
              ),
            }
          : day,
      ),
    );
  }

  function applyDedicationType(type: "TC" | "MT" | "HC") {
    setDedicationType(type);
    setSchedules((current) =>
      current.map((day) => ({
        ...day,
        slots: day.slots.map((slot) => ({
          ...slot,
          enabled:
            type === "HC"
              ? false
              : day.dayOfWeek <= 5 ||
                (day.dayOfWeek === 6 && slot.key === "morning"),
        })),
      })),
    );
  }

  const selectedWeeklyMinutes = schedules.reduce(
    (total, day) =>
      total +
      day.slots
        .filter((slot) => slot.enabled)
        .reduce(
          (dayTotal, slot) =>
            dayTotal + toMinutes(slot.endTime) - toMinutes(slot.startTime),
          0,
        ),
    0,
  );

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const selectedSchedules = schedules.flatMap((day) =>
      day.slots
        .filter((slot) => slot.enabled)
        .map((slot) => ({
          dayOfWeek: day.dayOfWeek,
          shiftKey: slot.key,
          startTime: slot.startTime,
          endTime: slot.endTime,
        })),
    );
    if (!teacherId) {
      setError("Selecciona un docente válido de la lista.");
      return;
    }
    if (!selectedSchedules.length) {
      setError("Activa al menos una jornada en un día de la semana.");
      return;
    }
    if (dedicationType === "MT" && selectedWeeklyMinutes > 20 * 60) {
      setError(
        "La disponibilidad de medio tiempo no puede superar 20 horas semanales.",
      );
      return;
    }
    if (
      selectedSchedules.some(
        (schedule) => schedule.endTime <= schedule.startTime,
      )
    ) {
      setError(
        "La hora final debe ser posterior a la hora inicial en cada jornada seleccionada.",
      );
      return;
    }
    setSaving(true);
    try {
      const form = new FormData(event.currentTarget);
      form.set("teacherId", String(teacherId));
      form.set("daySchedules", JSON.stringify(selectedSchedules));
      form.set("startsOn", dateRange.startsOn);
      form.set("endsOn", dateRange.endsOn);
      if (customDates) form.set("customDateRange", "on");
      else form.delete("customDateRange");
      await saveAvailability(form);
      setDialogOpen(false);
      await notifyTableSaved(
        editing ? "Disponibilidad actualizada" : "Disponibilidad creada",
      );
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "No fue posible guardar la disponibilidad.",
      );
    } finally {
      setSaving(false);
    }
  }

  function activateRow(
    event: KeyboardEvent<HTMLTableRowElement>,
    group: AvailabilityGroup,
  ) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openDetails(group);
    }
  }
  async function archive(row: AvailabilityRow) {
    if (
      !(await confirmTableDelete(
        `Retirar la disponibilidad de ${row.teacher} para ${days[row.dayOfWeek]} ${clock(row.startMinute)}–${clock(row.endMinute)}?`,
      ))
    )
      return;
    try {
      const form = new FormData();
      form.set("ruleId", String(row.id));
      form.set("teacherId", String(row.teacherId));
      await archiveAvailability(form);
      await notifyTableSaved("Disponibilidad retirada");
    } catch (caught) {
      await notifyTableError(
        caught instanceof Error
          ? caught.message
          : "No fue posible retirar la disponibilidad.",
      );
    }
  }
  async function remove(row: AvailabilityRow) {
    if (
      !(await confirmTableDelete(
        `Eliminar permanentemente la disponibilidad de ${row.teacher} para ${days[row.dayOfWeek]} ${clock(row.startMinute)}–${clock(row.endMinute)}? Esta acción no se puede deshacer.`,
      ))
    )
      return;
    try {
      const form = new FormData();
      form.set("ruleId", String(row.id));
      form.set("teacherId", String(row.teacherId));
      await deleteAvailability(form);
      await notifyTableSaved("Disponibilidad eliminada");
    } catch (caught) {
      await notifyTableError(
        caught instanceof Error
          ? caught.message
          : "No fue posible eliminar la disponibilidad.",
      );
    }
  }

  return (
    <section
      className="planeaia-availability-table-grid planeaia-table-ratio"
      data-table-ratio="planeaia-availability"
      aria-labelledby="planeaia-availability-title"
    >
      <div className="planeaia-availability-heading">
        <div>
          <p className="eyebrow">TableRatio RATIO · disponibilidad docente</p>
          <h2 id="planeaia-availability-title">
            Docentes con disponibilidad configurada
          </h2>
          <p>
            {canManageAnyTeacher
              ? "Gestiona los docentes dentro de tu alcance institucional."
              : "Consulta y edita únicamente tu propia disponibilidad."}{" "}
            Se muestran únicamente docentes con disponibilidad configurada en
            los períodos disponibles.
          </p>
        </div>
        <button
          type="button"
          className="button button-primary planeaia-table-action-button"
          onClick={openCreate}
          aria-label="Agregar disponibilidad"
          title="Agregar disponibilidad"
        >
          <PlusIcon aria-hidden="true" /> <span>Agregar</span>
        </button>
      </div>
      <div className="planeaia-availability-toolbar">
        <label>
          Buscar docente o franja
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Nombre, día, período u hora"
          />
        </label>
        <div className="planeaia-availability-table-controls">
          <label>
            Ordenar por
            <select
              value={sortKey}
              onChange={(event) =>
                setSortKey(event.target.value as AvailabilitySortKey)
              }
              aria-label="Ordenar disponibilidades por"
            >
              <option value="teacher">Docente</option>
              <option value="period">Período</option>
              <option value="status">Estado</option>
            </select>
          </label>
          <button
            type="button"
            className="planeaia-table-icon-button"
            onClick={() =>
              setSortDirection((current) =>
                current === "asc" ? "desc" : "asc",
              )
            }
            aria-label={`Orden ${sortDirection === "asc" ? "ascendente" : "descendente"}`}
            title={`Cambiar a orden ${sortDirection === "asc" ? "descendente" : "ascendente"}`}
          >
            {sortDirection === "asc" ? (
              <ArrowUpIcon aria-hidden="true" />
            ) : (
              <ArrowDownIcon aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
      {visibleGroups.length ? (
        <>
          <div className="planeaia-availability-table-wrap">
            <table className="planeaia-availability-table">
              <caption className="sr-only">
                TableRatio de docentes con disponibilidad configurada
              </caption>
              <thead>
                <tr>
                  <th
                    aria-sort={
                      sortKey === "teacher"
                        ? sortDirection === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                  >
                    Docente
                  </th>
                  <th>Correo</th>
                  <th
                    aria-sort={
                      sortKey === "period"
                        ? sortDirection === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                  >
                    Período
                  </th>
                  <th>Dedicación</th>
                  <th
                    aria-sort={
                      sortKey === "status"
                        ? sortDirection === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                  >
                    Estado
                  </th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {pagedGroups.map((group) => {
                const primaryRule =
                  group.rules.find((rule) => rule.status === "ACTIVE") ??
                  group.rules[0];
                return (
                  <tr
                    key={group.key}
                    tabIndex={0}
                    onDoubleClick={() => openDetails(group)}
                    onKeyDown={(event) => activateRow(event, group)}
                  >
                    <td data-label="Docente">
                      <strong>{group.teacher}</strong>
                    </td>
                    <td data-label="Correo">
                      <a href={`mailto:${group.teacherEmail}`}>{group.teacherEmail}</a>
                    </td>
                    <td data-label="Período">{group.period}</td>
                    <td data-label="Dedicación">
                      <span className="planeaia-dedication-badge">
                        {dedicationLabels[group.dedicationType]}
                      </span>
                    </td>
                    <td data-label="Estado">
                      <span className="planeaia-table-status">
                        {group.status === "ACTIVE" ? "Activa" : "Archivada"}
                      </span>
                    </td>
                    <td data-label="Acciones">
                      <div className="planeaia-table-actions">
                        <button
                          type="button"
                          className="planeaia-table-icon-button"
                          onClick={() => openDetails(group)}
                          aria-label={`Ver disponibilidad extendida de ${group.teacher}`}
                          title="Ver disponibilidad extendida"
                        >
                          <CalendarDaysIcon aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="planeaia-table-icon-button"
                          onClick={() => openEdit(primaryRule)}
                          aria-label={`Editar disponibilidad de ${group.teacher}`}
                          title="Editar"
                        >
                          <PencilSquareIcon aria-hidden="true" />
                        </button>
                        {primaryRule.status === "ACTIVE" ? (
                          <button
                            type="button"
                            className="planeaia-table-icon-button is-danger"
                            onClick={() => void archive(primaryRule)}
                            aria-label={`Retirar disponibilidad de ${group.teacher}`}
                            title="Retirar"
                          >
                            <ArchiveBoxIcon aria-hidden="true" />
                          </button>
                        ) : null}
                        <button
                          type="button"
                          className="planeaia-table-icon-button is-danger"
                          onClick={() => void remove(primaryRule)}
                          aria-label={`Eliminar permanentemente disponibilidad de ${group.teacher}`}
                          title="Eliminar permanentemente"
                        >
                          <TrashIcon aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div
            className="planeaia-table-pagination"
            aria-label="Paginación de disponibilidades"
          >
            <label>
              Registros por página
              <select
                value={pageSize}
                onChange={(event) => setPageSize(Number(event.target.value))}
                aria-label="Registros por página"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </label>
            <span role="status">
              {sortedGroups.length === 0
                ? "0 docentes"
                : `Mostrando ${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, sortedGroups.length)} de ${sortedGroups.length} docentes`}
            </span>
            <div className="planeaia-table-pagination-actions">
              <button
                type="button"
                className="planeaia-table-icon-button"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                aria-label="Página anterior"
                title="Página anterior"
              >
                <ChevronLeftIcon aria-hidden="true" />
              </button>
              <span aria-live="polite">
                Página {page} de {pageCount}
              </span>
              <button
                type="button"
                className="planeaia-table-icon-button"
                disabled={page >= pageCount}
                onClick={() =>
                  setPage((current) => Math.min(pageCount, current + 1))
                }
                aria-label="Página siguiente"
                title="Página siguiente"
              >
                <ChevronRightIcon aria-hidden="true" />
              </button>
            </div>
          </div>
        </>
      ) : (
        <div
          className="planeaia-readonly-empty planeaia-availability-empty"
          role="status"
        >
          <CalendarDaysIcon aria-hidden="true" />
          <strong>
            No hay docentes con disponibilidad configurada para tu alcance.
          </strong>
          <p>Agrega una franja para que dirección pueda programar sesiones.</p>
          <button
            type="button"
            className="button button-primary planeaia-empty-action"
            onClick={openCreate}
          >
            <PlusIcon aria-hidden="true" /> Agregar disponibilidad
          </button>
        </div>
      )}
      <dialog
        ref={dialogRef}
        className="planeaia-availability-dialog"
        aria-labelledby="planeaia-availability-dialog-title"
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
      >
        <form onSubmit={(event) => void submit(event)}>
          <div className="planeaia-availability-dialog-header">
            <div>
              <p className="eyebrow">
                {editing ? "Editar disponibilidad" : "Nueva disponibilidad"}
              </p>
              <h3 id="planeaia-availability-dialog-title">
                {editing
                  ? "Editar franja docente"
                  : "Configurar disponibilidad docente"}
              </h3>
              <p>Selecciona el docente, los días y las jornadas disponibles.</p>
            </div>
            <button
              type="button"
              className="planeaia-dialog-close"
              onClick={close}
              aria-label="Cerrar modal"
            >
              ×
            </button>
          </div>
          <div className="planeaia-availability-dialog-fields">
            <label
              className="planeaia-teacher-field"
              htmlFor="planeaia-teacher-autocomplete"
            >
              Seleccionar docente
              <input
                id="planeaia-teacher-autocomplete"
                list="planeaia-teacher-options"
                value={teacherSearch}
                readOnly={!canManageAnyTeacher}
                onChange={(event) => {
                  setTeacherSearch(event.target.value);
                  setTeacherId(
                    teachers.find(
                      (teacher) => teacher.label === event.target.value,
                    )?.id ?? 0,
                  );
                }}
                placeholder="Escribe el nombre del docente"
                autoComplete="off"
                required
              />
              <datalist id="planeaia-teacher-options">
                {teachers.map((teacher) => (
                  <option key={teacher.id} value={teacher.label} />
                ))}
              </datalist>
            </label>
            <input type="hidden" name="teacherId" value={teacherId || ""} />
            <label>
              Período académico
              <select
                name="academicPeriodId"
                value={String(modalPeriodId ?? "")}
                onChange={(event) => changePeriod(Number(event.target.value))}
                required
              >
                {periods.map((period) => (
                  <option value={period.id} key={period.id}>
                    {period.label}
                  </option>
                ))}
              </select>
            </label>
            <fieldset className="planeaia-dedication-fieldset">
              <legend>Dedicación docente</legend>
              <div className="planeaia-dedication-options">
                {(["TC", "MT", "HC"] as const).map((type) => (
                  <label key={type} className="planeaia-dedication-option">
                    <input
                      type="radio"
                      name="dedicationType"
                      value={type}
                      checked={dedicationType === type}
                      onChange={() => applyDedicationType(type)}
                    />
                    <span>
                      <strong>{dedicationOptionLabels[type]}</strong>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className="planeaia-day-schedule-fieldset">
              <legend>Días y jornadas</legend>
              <p className="planeaia-form-help">
                Activa una jornada y ajusta sus horas junto al día
                correspondiente.
              </p>
              <div className="planeaia-day-schedule-scroll">
                <div
                  className="planeaia-day-schedule-grid"
                  role="table"
                  aria-label="Días y jornadas de disponibilidad"
                >
                  <div className="planeaia-day-schedule-header" role="row">
                    <span role="columnheader">Día</span>
                    {shifts.map((shift) => (
                      <span role="columnheader" key={shift.key}>
                        {shift.label}
                        <small>{shift.range}</small>
                      </span>
                    ))}
                  </div>
                  {schedules.map((day) => (
                    <div
                      className="planeaia-day-schedule-row"
                      role="row"
                      key={day.dayOfWeek}
                    >
                      <strong role="rowheader">{day.label}</strong>
                      {day.slots.map((slot) => {
                        const window = shifts.find(
                          (shift) => shift.key === slot.key,
                        )!;
                        return (
                          <div
                            className="planeaia-day-schedule-cell"
                            role="cell"
                            key={slot.key}
                          >
                            <label className="planeaia-day-check">
                              <input
                                type="checkbox"
                                checked={slot.enabled}
                                disabled={
                                  day.dayOfWeek === 7 && slot.key === "night"
                                }
                                onChange={(event) =>
                                  updateSlot(day.dayOfWeek, slot.key, {
                                    enabled: event.target.checked,
                                  })
                                }
                                aria-label={`Activar ${day.label}, jornada ${slot.label}`}
                              />
                            </label>
                            <div className="planeaia-slot-times">
                              <label>
                                Desde
                                <input
                                  type="time"
                                  value={slot.startTime}
                                  min={window.startTime}
                                  max={window.endTime}
                                  disabled={!slot.enabled}
                                  onChange={(event) =>
                                    updateSlot(day.dayOfWeek, slot.key, {
                                      startTime: event.target.value,
                                    })
                                  }
                                  aria-label={`Hora inicial ${day.label} ${slot.label}`}
                                />
                              </label>
                              <label>
                                Hasta
                                <input
                                  type="time"
                                  value={slot.endTime}
                                  min={window.startTime}
                                  max={window.endTime}
                                  disabled={!slot.enabled}
                                  onChange={(event) =>
                                    updateSlot(day.dayOfWeek, slot.key, {
                                      endTime: event.target.value,
                                    })
                                  }
                                  aria-label={`Hora final ${day.label} ${slot.label}`}
                                />
                              </label>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </fieldset>
            <input
              type="hidden"
              name="daySchedules"
              value={serializedSchedules}
            />
            <label className="planeaia-date-toggle">
              <span>
                <input
                  type="checkbox"
                  checked={customDates}
                  onChange={(event) => toggleCustomDates(event.target.checked)}
                />{" "}
                Personalizar fechas de vigencia
              </span>
              <small>
                Si no se activa, se usará automáticamente toda la duración del
                período académico.
              </small>
            </label>
            {customDates ? (
              <div className="planeaia-date-fields">
                <label>
                  Desde
                  <input
                    name="startsOn"
                    type="text"
                    value={dateRange.startsOn}
                    onChange={(event) =>
                      setDateRange((current) => ({
                        ...current,
                        startsOn: event.target.value,
                      }))
                    }
                    inputMode="numeric"
                    pattern={datePattern}
                    placeholder="dd/mm/yyyy"
                    aria-label="Fecha inicial dd/mm/yyyy"
                  />
                </label>
                <label>
                  Hasta
                  <input
                    name="endsOn"
                    type="text"
                    value={dateRange.endsOn}
                    onChange={(event) =>
                      setDateRange((current) => ({
                        ...current,
                        endsOn: event.target.value,
                      }))
                    }
                    inputMode="numeric"
                    pattern={datePattern}
                    placeholder="dd/mm/yyyy"
                    aria-label="Fecha final dd/mm/yyyy"
                  />
                </label>
              </div>
            ) : null}
            <input type="hidden" name="timeZone" value={timeZone} />
          </div>
          <input type="hidden" name="ruleId" value={editing?.id ?? ""} />
          {error ? (
            <p className="planeaia-form-error" role="alert">
              {error}
            </p>
          ) : null}
          <div className="planeaia-dialog-actions">
            <button
              type="button"
              className="button button-secondary"
              onClick={close}
              disabled={saving}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="button button-primary"
              disabled={saving}
            >
              {saving
                ? "Guardando…"
                : editing
                  ? "Guardar cambios"
                  : "Crear disponibilidad"}
            </button>
          </div>
        </form>
      </dialog>
      {details ? (
        <dialog
          ref={detailsDialogRef}
          className="planeaia-availability-detail-dialog"
          aria-labelledby="planeaia-availability-detail-title"
          onCancel={(event) => {
            event.preventDefault();
            closeDetails();
          }}
        >
          <form method="dialog" onSubmit={(event) => event.preventDefault()}>
            <div className="planeaia-availability-dialog-header">
              <div>
                <p className="eyebrow">Disponibilidad extendida</p>
                <h3 id="planeaia-availability-detail-title">
                  {details.teacher}
                </h3>
                <p>{details.period}</p>
              </div>
              <button
                type="button"
                className="planeaia-dialog-close"
                onClick={closeDetails}
                aria-label="Cerrar disponibilidad extendida"
              >
                ×
              </button>
            </div>
            <div className="planeaia-availability-detail-list">
              <table className="planeaia-detail-table">
                <caption className="sr-only">
                  Días y horarios disponibles de {details.teacher}
                </caption>
                <thead>
                  <tr>
                    <th>Día</th>
                    <th>Horario</th>
                    <th>Vigencia</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {details.rules.map((row) => (
                    <tr key={row.id}>
                      <td data-label="Día">
                        <strong>
                          {days[row.dayOfWeek] ?? "Día pendiente"}
                        </strong>
                      </td>
                      <td data-label="Horario">
                        {clock(row.startMinute)}–{clock(row.endMinute)}
                      </td>
                      <td data-label="Vigencia">
                        {displayDate(row.startsOn)} – {displayDate(row.endsOn)}
                      </td>
                      <td data-label="Estado">
                        <span className="planeaia-table-status">
                          {row.status === "ACTIVE" ? "Activa" : "Archivada"}
                        </span>
                      </td>
                      <td data-label="Acciones">
                        <div className="planeaia-table-actions">
                          <button
                            type="button"
                            className="planeaia-table-icon-button"
                            onClick={() => {
                              closeDetails();
                              openEdit(row);
                            }}
                            aria-label={`Editar ${days[row.dayOfWeek] ?? "día"} de ${details.teacher}`}
                            title="Editar"
                          >
                            <PencilSquareIcon aria-hidden="true" />
                          </button>
                          {row.status === "ACTIVE" ? (
                            <button
                              type="button"
                              className="planeaia-table-icon-button is-danger"
                              onClick={() => void archive(row)}
                              aria-label={`Retirar ${days[row.dayOfWeek] ?? "día"} de ${details.teacher}`}
                              title="Retirar"
                            >
                              <ArchiveBoxIcon aria-hidden="true" />
                            </button>
                          ) : null}
                          <button
                            type="button"
                            className="planeaia-table-icon-button is-danger"
                            onClick={() => void remove(row)}
                            aria-label={`Eliminar ${days[row.dayOfWeek] ?? "día"} de ${details.teacher}`}
                            title="Eliminar permanentemente"
                          >
                            <TrashIcon aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="planeaia-dialog-actions">
              <button
                type="button"
                className="button button-secondary"
                onClick={closeDetails}
              >
                Cerrar
              </button>
            </div>
          </form>
        </dialog>
      ) : null}
    </section>
  );
}
