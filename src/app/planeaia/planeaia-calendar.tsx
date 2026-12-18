"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";

type CalendarEvent = {
  id: string;
  title: string;
  start: string;
  end?: string;
  description?: string;
  category?: string;
  color?: string;
  location?: string;
  customFields?: Record<string, string | number | boolean | null>;
};

type CalendarFieldDefinition = {
  id: string;
  label: string;
  type:
    | "text"
    | "textarea"
    | "date"
    | "time"
    | "number"
    | "checkbox"
    | "select"
    | "url";
  order: number;
  visible?: boolean;
  required?: boolean;
  options?: Array<{ value: string; label: string }>;
  defaultValue?: string | number | boolean;
  helpText?: string;
};

const weekdayLabels = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const monthFormatter = new Intl.DateTimeFormat("es-CO", {
  month: "long",
  year: "numeric",
});
const fullDateFormatter = new Intl.DateTimeFormat("es-CO", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

function dateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}
function parseDate(value: string) {
  return new Date(`${value}T12:00:00`);
}
function timeValue(value: string) {
  const [hour, minute] = value.split(":").map(Number);
  return hour * 60 + minute;
}
function formatTime(value: string) {
  return value.slice(11, 16);
}
function monthDays(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const mondayOffset = (first.getDay() + 6) % 7;
  const start = new Date(first);
  start.setDate(first.getDate() - mondayOffset);
  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    return day;
  });
}

function FieldEditor({
  field,
  value,
  onChange,
}: {
  field: CalendarFieldDefinition;
  value: string | number | boolean | null | undefined;
  onChange: (value: string | number | boolean) => void;
}) {
  if (field.type === "textarea")
    return (
      <textarea
        id={`custom-${field.id}`}
        rows={3}
        value={String(value ?? "")}
        onChange={(event) => onChange(event.target.value)}
        aria-describedby={field.helpText ? `help-${field.id}` : undefined}
      />
    );
  if (field.type === "checkbox")
    return (
      <input
        id={`custom-${field.id}`}
        type="checkbox"
        checked={Boolean(value)}
        onChange={(event) => onChange(event.target.checked)}
      />
    );
  if (field.type === "select")
    return (
      <select
        id={`custom-${field.id}`}
        value={String(value ?? "")}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">Selecciona una opción</option>
        {field.options?.map((option) => (
          <option value={option.value} key={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  return (
    <input
      id={`custom-${field.id}`}
      type={field.type}
      value={String(value ?? "")}
      onChange={(event) =>
        onChange(
          field.type === "number"
            ? Number(event.target.value)
            : event.target.value,
        )
      }
      aria-describedby={field.helpText ? `help-${field.id}` : undefined}
    />
  );
}

export function PlaneaIACalendar({
  events,
  periods,
  selectedPeriodId,
  timeZone,
  saveAvailability,
  showAvailabilityEditor = true,
}: {
  events: CalendarEvent[];
  periods: Array<{
    id: number;
    label: string;
    startsOn: string;
    endsOn: string;
  }>;
  selectedPeriodId?: number;
  timeZone: string;
  saveAvailability: (formData: FormData) => Promise<void>;
  showAvailabilityEditor?: boolean;
}) {
  const selectedPeriod =
    periods.find((period) => period.id === selectedPeriodId) ?? periods[0];
  const todayKey = dateKey(new Date());
  const calendarReferenceKey =
    selectedPeriod && todayKey < selectedPeriod.startsOn
      ? selectedPeriod.startsOn
      : todayKey;
  const initialCalendarDate = parseDate(calendarReferenceKey);
  const [month, setMonth] = useState(
    () =>
      new Date(
        initialCalendarDate.getFullYear(),
        initialCalendarDate.getMonth(),
        1,
      ),
  );
  const [activeDate, setActiveDate] = useState(() => calendarReferenceKey);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [repeat, setRepeat] = useState(true);
  const [customFields, setCustomFields] = useState<CalendarFieldDefinition[]>([
    {
      id: "nota",
      label: "Nota para la disponibilidad",
      type: "textarea",
      order: 1,
      visible: true,
      helpText: "Opcional. Ayuda a recordar una condición de esta franja.",
    },
  ]);
  const [customValues, setCustomValues] = useState<
    Record<string, string | number | boolean>
  >({});
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const days = useMemo(() => monthDays(month), [month]);
  const activeEvents = events.filter(
    (event) => event.start.slice(0, 10) === activeDate,
  );
  const activeDateLabel = fullDateFormatter.format(parseDate(activeDate));

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (dialogOpen && !dialog.open) dialog.showModal();
    if (!dialogOpen && dialog.open) dialog.close();
  }, [dialogOpen]);

  useEffect(() => {
    const referenceDate = parseDate(calendarReferenceKey);
    setMonth(
      new Date(referenceDate.getFullYear(), referenceDate.getMonth(), 1),
    );
    setActiveDate(calendarReferenceKey);
  }, [calendarReferenceKey]);

  function openCreate(day = activeDate, opener?: HTMLButtonElement) {
    if (!showAvailabilityEditor) return;
    openerRef.current = opener ?? null;
    setActiveDate(day);
    setError("");
    setStatus("");
    setCustomValues({});
    setDirty(false);
    setDialogOpen(true);
  }

  function closeDialog() {
    if (
      saving ||
      (dirty &&
        !window.confirm("Hay cambios sin guardar. ¿Deseas cerrar la modal?"))
    )
      return;
    setDialogOpen(false);
    requestAnimationFrame(() => openerRef.current?.focus());
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setStatus("");
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    const start = String(formData.get("startTime") ?? "");
    const end = String(formData.get("endTime") ?? "");
    if (timeValue(end) <= timeValue(start)) {
      setError("La hora final debe ser posterior a la hora inicial.");
      setSaving(false);
      return;
    }
    try {
      await saveAvailability(formData);
      setStatus("Disponibilidad guardada.");
      setDirty(false);
      setDialogOpen(false);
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

  function addField() {
    const id = `campo-${Date.now()}`;
    setCustomFields((current) => [
      ...current,
      {
        id,
        label: "Nuevo campo",
        type: "text",
        order: current.length + 1,
        visible: true,
      },
    ]);
  }

  function removeField(id: string) {
    if (
      customValues[id] !== undefined &&
      !window.confirm(
        "Este campo tiene un valor. ¿Deseas eliminarlo y perder ese valor?",
      )
    )
      return;
    setCustomFields((current) => current.filter((field) => field.id !== id));
    setCustomValues((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  }
  function moveField(id: string, direction: -1 | 1) {
    setCustomFields((current) => {
      const ordered = [...current].sort(
        (left, right) => left.order - right.order,
      );
      const index = ordered.findIndex((field) => field.id === id);
      const swap = index + direction;
      if (index < 0 || swap < 0 || swap >= ordered.length) return current;
      [ordered[index], ordered[swap]] = [ordered[swap], ordered[index]];
      return ordered.map((field, fieldIndex) => ({
        ...field,
        order: fieldIndex + 1,
      }));
    });
  }

  return (
    <section
      className="planeaia-calendar-workspace"
      data-availability-editor={showAvailabilityEditor ? "true" : "false"}
      aria-labelledby="planeaia-calendar-title"
    >
      <div className="planeaia-calendar-toolbar">
        <div>
          <p className="eyebrow">
            Calendario de sesiones · locale=&quot;es&quot;
          </p>
          <h2 id="planeaia-calendar-title">Sesiones programadas</h2>
          <p className="planeaia-calendar-helper">
            Consulta tus sesiones programadas y conserva la disponibilidad
            docente en el TableGrid superior.
          </p>
        </div>
        {showAvailabilityEditor ? (
          <button
            className="button"
            type="button"
            onClick={(event) => openCreate(activeDate, event.currentTarget)}
            aria-haspopup="dialog"
          >
            Agregar disponibilidad
          </button>
        ) : null}
      </div>
      <div className="planeaia-calendar-controls">
        <button
          className="button button-secondary button-small"
          type="button"
          onClick={() =>
            setMonth(
              (current) =>
                new Date(current.getFullYear(), current.getMonth() - 1, 1),
            )
          }
          aria-label="Mes anterior"
        >
          Anterior
        </button>
        <h3 aria-live="polite">{monthFormatter.format(month)}</h3>
        <button
          className="button button-secondary button-small"
          type="button"
          onClick={() =>
            setMonth(
              (current) =>
                new Date(current.getFullYear(), current.getMonth() + 1, 1),
            )
          }
          aria-label="Mes siguiente"
        >
          Siguiente
        </button>
        <label className="planeaia-period-select">
          Período
          <select
            defaultValue={String(selectedPeriodId ?? periods[0]?.id ?? "")}
            aria-label="Período académico"
          >
            {periods.map((period) => (
              <option value={period.id} key={period.id}>
                {period.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="planeaia-calendar-layout">
        <div
          className="planeaia-calendar-grid"
          role="grid"
          aria-label="Calendario mensual de disponibilidad y sesiones"
        >
          <div className="planeaia-weekdays" role="row">
            {weekdayLabels.map((label) => (
              <span role="columnheader" key={label}>
                {label}
              </span>
            ))}
          </div>
          <div className="planeaia-calendar-days">
            {days.map((day) => {
              const key = dateKey(day);
              const dayEvents = events.filter(
                (event) => event.start.slice(0, 10) === key,
              );
              const outside = day.getMonth() !== month.getMonth();
              return (
                <button
                  type="button"
                  role="gridcell"
                  className={`planeaia-calendar-day ${outside ? "is-outside" : ""} ${activeDate === key ? "is-selected" : ""}`}
                  key={key}
                  onClick={(event) => {
                    setActiveDate(key);
                    if (event.detail === 2)
                      openCreate(key, event.currentTarget);
                  }}
                  aria-label={`${fullDateFormatter.format(day)}${dayEvents.length ? `, ${dayEvents.length} eventos` : ""}`}
                >
                  <span className="planeaia-day-number">{day.getDate()}</span>
                  <span className="planeaia-day-events">
                    {dayEvents.slice(0, 3).map((item) => (
                      <span
                        className="planeaia-event-label"
                        data-category={item.category ?? "disponibilidad"}
                        key={item.id}
                        title={item.title}
                      >
                        {item.title}
                      </span>
                    ))}
                    {dayEvents.length > 3 && (
                      <span className="planeaia-more-events">
                        +{dayEvents.length - 3} más
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <aside
          className="planeaia-day-panel"
          aria-labelledby="planeaia-selected-day"
        >
          <p className="eyebrow">Día seleccionado</p>
          <h3 id="planeaia-selected-day">{activeDateLabel}</h3>
          <button
            className="button button-secondary button-small"
            type="button"
            onClick={(event) => openCreate(activeDate, event.currentTarget)}
            aria-haspopup="dialog"
          >
            Agregar en este día
          </button>
          {activeEvents.length ? (
            <ul>
              {activeEvents.map((event) => (
                <li key={event.id}>
                  <span
                    className="planeaia-event-dot"
                    data-category={event.category ?? "disponibilidad"}
                  />
                  <div>
                    <strong>{event.title}</strong>
                    <small>
                      {formatTime(event.start)}
                      {event.end ? ` – ${formatTime(event.end)}` : ""}
                    </small>
                    {event.location && <small>{event.location}</small>}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="planeaia-empty-state">
              No hay eventos para este día. Agrega una franja o selecciona otra
              fecha.
            </p>
          )}
          <div className="planeaia-calendar-legend">
            <span>
              <i data-category="disponibilidad" />
              Disponibilidad docente
            </span>
            <span>
              <i data-category="sesion" />
              Sesión publicada
            </span>
            <span>
              <i data-category="borrador" />
              Borrador de programación
            </span>
          </div>
        </aside>
      </div>
      <dialog
        ref={dialogRef}
        className="planeaia-event-dialog"
        aria-labelledby="planeaia-event-dialog-title"
        onCancel={(event) => {
          event.preventDefault();
          closeDialog();
        }}
      >
        <form onSubmit={submit} onChange={() => setDirty(true)}>
          <div className="planeaia-dialog-heading">
            <div>
              <p className="eyebrow">Nueva franja recurrente</p>
              <h2 id="planeaia-event-dialog-title">Agregar disponibilidad</h2>
              <p>Se repetirá semanalmente dentro del rango seleccionado.</p>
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
          <div className="planeaia-dialog-fields">
            <label>
              Período académico
              <select
                name="academicPeriodId"
                defaultValue={String(selectedPeriodId ?? periods[0]?.id ?? "")}
                required
              >
                {periods.map((period) => (
                  <option value={period.id} key={period.id}>
                    {period.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Día de la semana
              <select
                name="dayOfWeek"
                defaultValue={String(
                  ((parseDate(activeDate).getDay() + 6) % 7) + 1,
                )}
                required
              >
                {weekdayLabels.map((label, index) => (
                  <option value={index + 1} key={label}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Hora inicial
              <input
                name="startTime"
                type="time"
                defaultValue="08:00"
                required
              />
            </label>
            <label>
              Hora final
              <input name="endTime" type="time" defaultValue="10:00" required />
            </label>
            <label>
              Desde
              <input
                name="startsOn"
                type="date"
                defaultValue={activeDate}
                required
              />
            </label>
            <label>
              Hasta
              <input
                name="endsOn"
                type="date"
                defaultValue={periods[0]?.endsOn ?? activeDate}
                required
              />
            </label>
            <label className="planeaia-wide-field">
              <span className="planeaia-checkbox-label">
                <input
                  type="checkbox"
                  checked={repeat}
                  onChange={(event) => setRepeat(event.target.checked)}
                />{" "}
                Repetir cada semana
              </span>
              <small>
                La repetición semanal es la forma estándar de disponibilidad.
              </small>
            </label>
            <input type="hidden" name="timeZone" value={timeZone} />
            {customFields
              .filter((field) => field.visible !== false)
              .sort((a, b) => a.order - b.order)
              .map((field) => (
                <label
                  key={field.id}
                  className={
                    field.type === "textarea" ? "planeaia-wide-field" : ""
                  }
                >
                  {field.label}
                  {field.required && <span aria-hidden="true"> *</span>}
                  <FieldEditor
                    field={field}
                    value={customValues[field.id] ?? field.defaultValue}
                    onChange={(value) =>
                      setCustomValues((current) => ({
                        ...current,
                        [field.id]: value,
                      }))
                    }
                  />
                  {field.helpText && (
                    <small id={`help-${field.id}`}>{field.helpText}</small>
                  )}
                </label>
              ))}
          </div>
          {error && (
            <p className="planeaia-form-error" role="alert">
              {error}
            </p>
          )}
          {status && (
            <p className="planeaia-form-status" role="status">
              {status}
            </p>
          )}
          <details className="planeaia-field-config">
            <summary>Personalizar campos del formulario</summary>
            <p>
              Los campos estructurales se mantienen. Puedes agregar, ocultar,
              ordenar o eliminar campos opcionales.
            </p>
            {customFields.map((field) => (
              <div className="planeaia-field-config-row" key={field.id}>
                <input
                  aria-label={`Etiqueta de ${field.id}`}
                  value={field.label}
                  onChange={(event) =>
                    setCustomFields((current) =>
                      current.map((item) =>
                        item.id === field.id
                          ? { ...item, label: event.target.value }
                          : item,
                      ),
                    )
                  }
                />
                <select
                  aria-label={`Tipo de ${field.label}`}
                  value={field.type}
                  onChange={(event) =>
                    setCustomFields((current) =>
                      current.map((item) =>
                        item.id === field.id
                          ? {
                              ...item,
                              type: event.target
                                .value as CalendarFieldDefinition["type"],
                            }
                          : item,
                      ),
                    )
                  }
                >
                  <option value="text">Texto</option>
                  <option value="textarea">Texto largo</option>
                  <option value="date">Fecha</option>
                  <option value="time">Hora</option>
                  <option value="number">Número</option>
                  <option value="checkbox">Casilla</option>
                  <option value="select">Lista</option>
                  <option value="url">URL</option>
                </select>
                <button
                  type="button"
                  className="button button-secondary button-small"
                  onClick={() => moveField(field.id, -1)}
                  aria-label={`Subir ${field.label}`}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="button button-secondary button-small"
                  onClick={() => moveField(field.id, 1)}
                  aria-label={`Bajar ${field.label}`}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="button button-danger button-small"
                  onClick={() => removeField(field.id)}
                >
                  Eliminar
                </button>
              </div>
            ))}
            <button
              type="button"
              className="button button-secondary button-small"
              onClick={addField}
            >
              Agregar campo
            </button>
          </details>
          <div className="planeaia-dialog-actions">
            <button
              className="button button-secondary"
              type="button"
              onClick={closeDialog}
              disabled={saving}
            >
              Cancelar
            </button>
            <button className="button" type="submit" disabled={saving}>
              {saving ? "Guardando…" : "Guardar disponibilidad"}
            </button>
          </div>
        </form>
      </dialog>
    </section>
  );
}
