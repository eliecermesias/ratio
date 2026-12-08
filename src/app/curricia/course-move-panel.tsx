"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  DocumentTextIcon,
  PaperClipIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { updateCurricularCourse, uploadCourseDocument } from "./actions";

type Course = {
  id: number;
  termNumber: number;
  course: {
    code: string;
    name: string;
    abbreviation: string | null;
    credits: number;
    attachment: {
      id: number;
      originalName: string;
      mimeType: string;
      pdfPath: string | null;
    } | null;
  };
};
type Field = "name" | "code" | "abbreviation" | "credits" | "termNumber";
type SaveState = "idle" | "saving" | "saved" | "error";
const pageSize = 8;

export function CourseMovePanel({
  courses,
  programId,
  mapId,
  periodCount,
  periodLabel,
  onCreateCourse,
}: {
  courses: Course[];
  programId: number;
  mapId: number;
  periodCount: number;
  periodLabel: string;
  onCreateCourse: () => void;
}) {
  const [rows, setRows] = useState(courses);
  const [editing, setEditing] = useState<{ id: number; field: Field } | null>(
    null,
  );
  const [filter, setFilter] = useState("");
  const [sort, setSort] = useState<{ field: Field; direction: "asc" | "desc" }>(
    { field: "termNumber", direction: "asc" },
  );
  const [page, setPage] = useState(1);
  const [saveStates, setSaveStates] = useState<Record<number, SaveState>>({});
  const [viewerAttachment, setViewerAttachment] =
    useState<Course["course"]["attachment"]>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [attachmentCourseId, setAttachmentCourseId] = useState<number | null>(
    null,
  );
  useEffect(() => {
    setRows(courses);
  }, [courses]);
  const filteredRows = useMemo(() => {
    const needle = filter.trim().toLocaleLowerCase("es-CO");
    return rows.filter(
      (item) =>
        !needle ||
        [
          item.course.name,
          item.course.code,
          item.course.abbreviation ?? "",
          String(item.course.credits),
          String(item.termNumber),
        ].some((value) => value.toLocaleLowerCase("es-CO").includes(needle)),
    );
  }, [filter, rows]);
  const sortedRows = useMemo(
    () =>
      [...filteredRows].sort((left, right) => {
        const leftValue =
          sort.field === "termNumber"
            ? left.termNumber
            : sort.field === "credits"
              ? left.course.credits
              : left.course[sort.field];
        const rightValue =
          sort.field === "termNumber"
            ? right.termNumber
            : sort.field === "credits"
              ? right.course.credits
              : right.course[sort.field];
        const comparison = String(leftValue ?? "").localeCompare(
          String(rightValue ?? ""),
          "es",
          { numeric: true, sensitivity: "base" },
        );
        return sort.direction === "asc" ? comparison : -comparison;
      }),
    [filteredRows, sort],
  );
  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const visibleRows = sortedRows.slice((page - 1) * pageSize, page * pageSize);

  function setSortField(field: Field) {
    setSort((current) =>
      current.field === field
        ? { field, direction: current.direction === "asc" ? "desc" : "asc" }
        : { field, direction: "asc" },
    );
    setPage(1);
  }
  function updateRow(id: number, field: Field, value: string) {
    setRows((current) =>
      current.map((item) =>
        item.id !== id
          ? item
          : field === "termNumber"
            ? { ...item, termNumber: Number(value) }
            : field === "credits"
              ? { ...item, course: { ...item.course, credits: Number(value) } }
              : { ...item, course: { ...item.course, [field]: value } },
      ),
    );
  }
  async function saveRow(row: Course) {
    setEditing(null);
    setSaveStates((current) => ({ ...current, [row.id]: "saving" }));
    const form = new FormData();
    form.set("programId", String(programId));
    form.set("mapId", String(mapId));
    form.set("courseId", String(row.id));
    form.set("name", row.course.name);
    form.set("code", row.course.code === "Sin código" ? "" : row.course.code);
    form.set("abbreviation", row.course.abbreviation ?? "");
    form.set("credits", String(row.course.credits));
    form.set("termNumber", String(row.termNumber));
    try {
      await updateCurricularCourse(form);
      setSaveStates((current) => ({ ...current, [row.id]: "saved" }));
    } catch {
      setSaveStates((current) => ({ ...current, [row.id]: "error" }));
    }
  }
  async function attachFile(row: Course, file: File) {
    const form = new FormData();
    form.set("programId", String(programId));
    form.set("mapId", String(mapId));
    form.set("courseId", String(row.id));
    form.set("file", file);
    setSaveStates((current) => ({ ...current, [row.id]: "saving" }));
    try {
      const attachment = await uploadCourseDocument(form);
      setRows((current) =>
        current.map((item) =>
          item.id === row.id
            ? { ...item, course: { ...item.course, attachment } }
            : item,
        ),
      );
      setSaveStates((current) => ({ ...current, [row.id]: "saved" }));
    } catch {
      setSaveStates((current) => ({ ...current, [row.id]: "error" }));
    }
  }

  function renderEditor(item: Course, field: Field) {
    const isEditing = editing?.id === item.id && editing.field === field;
    const value =
      field === "termNumber"
        ? item.termNumber
        : field === "credits"
          ? item.course.credits
          : (item.course[field] ?? "");
    if (!isEditing)
      return (
        <button
          type="button"
          className="curricia-course-editor-value"
          onDoubleClick={() => setEditing({ id: item.id, field })}
          onKeyDown={(event) => {
            if (event.key === "Enter") setEditing({ id: item.id, field });
          }}
          aria-label={`Editar ${field}`}
          title="Doble clic para editar"
        >
          {value ||
            (field === "code"
              ? "Sin código"
              : field === "abbreviation"
                ? "Sin sigla"
                : "—")}
        </button>
      );
    if (field === "termNumber")
      return (
        <select
          autoFocus
          className="curricia-course-editor-input"
          value={value}
          onChange={(event) => {
            updateRow(item.id, field, event.target.value);
            void saveRow({ ...item, termNumber: Number(event.target.value) });
          }}
          onBlur={() => setEditing(null)}
        >
          {Array.from({ length: periodCount }, (_, index) => (
            <option key={index + 1} value={index + 1}>
              {periodLabel} {index + 1}
            </option>
          ))}
        </select>
      );
    return (
      <input
        autoFocus
        className="curricia-course-editor-input"
        type={field === "credits" ? "number" : "text"}
        min={field === "credits" ? 1 : undefined}
        max={field === "credits" ? 30 : undefined}
        value={value}
        onChange={(event) => updateRow(item.id, field, event.target.value)}
        onBlur={(event) => {
          const nextValue = event.currentTarget.value;
          const next =
            field === "credits"
              ? {
                  ...item,
                  course: { ...item.course, credits: Number(nextValue) },
                }
              : { ...item, course: { ...item.course, [field]: nextValue } };
          updateRow(item.id, field, nextValue);
          void saveRow(next);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
          if (event.key === "Escape") setEditing(null);
        }}
      />
    );
  }

  return (
    <>
      <details className="curricia-accessible-move" open>
        <summary>Gestión de cursos</summary>
        <p className="curricia-accessible-hint">
          Doble clic en cualquier dato para editarlo. Los cambios se guardan
          automáticamente al terminar.
        </p>
        <div className="curricia-course-editor-toolbar">
          <label>
            Buscar curso
            <input
              value={filter}
              onChange={(event) => {
                setFilter(event.target.value);
                setPage(1);
              }}
              placeholder="Nombre, código o sigla"
            />
          </label>
          <span>{sortedRows.length} cursos</span>
          <button
            className="button button-small"
            type="button"
            onClick={onCreateCourse}
          >
            Crear curso
          </button>
        </div>
        <input
          ref={fileInputRef}
          className="sr-only"
          type="file"
          accept="application/pdf,.pdf,.doc,.docx,.xls,.xlsx"
          onChange={(event) => {
            const row = rows.find((item) => item.id === attachmentCourseId);
            const file = event.target.files?.[0];
            if (row && file) void attachFile(row, file);
            event.currentTarget.value = "";
          }}
        />
        <div className="curricia-course-editor-table-wrap">
          <table className="curricia-course-editor-table">
            <thead>
              <tr>
                {(
                  [
                    ["name", "Nombre del curso"],
                    ["code", "Código"],
                    ["abbreviation", "Sigla"],
                    ["credits", "Créditos"],
                    ["termNumber", "Período"],
                  ] as Array<[Field, string]>
                ).map(([field, label]) => (
                  <th scope="col" key={field}>
                    <button type="button" onClick={() => setSortField(field)}>
                      {label}
                      <span aria-hidden="true">
                        {sort.field === field
                          ? sort.direction === "asc"
                            ? " ↑"
                            : " ↓"
                          : " ↕"}
                      </span>
                    </button>
                  </th>
                ))}
                <th scope="col">Documentos</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.length ? (
                visibleRows.map((item) => {
                  const state = saveStates[item.id] ?? "idle";
                  return (
                    <tr key={item.id}>
                      <td data-label="Nombre del curso">
                        {renderEditor(item, "name")}
                      </td>
                      <td data-label="Código">{renderEditor(item, "code")}</td>
                      <td data-label="Sigla">
                        {renderEditor(item, "abbreviation")}
                      </td>
                      <td data-label="Créditos">
                        {renderEditor(item, "credits")}
                      </td>
                      <td data-label="Período">
                        {renderEditor(item, "termNumber")}
                        {state !== "idle" && (
                          <span
                            className={`curricia-course-editor-status is-${state}`}
                            role="status"
                            aria-live="polite"
                          >
                            {state === "saving"
                              ? "Guardando…"
                              : state === "saved"
                                ? "Guardado"
                                : "Error"}
                          </span>
                        )}
                      </td>
                      <td
                        data-label="Documentos"
                        className="curricia-course-editor-actions"
                      >
                        <button
                          className="curricia-course-icon-action"
                          type="button"
                          disabled={!item.course.attachment}
                          onClick={() =>
                            item.course.attachment &&
                            setViewerAttachment(item.course.attachment)
                          }
                          aria-label={`Ver documento de ${item.course.name}`}
                          title={
                            item.course.attachment
                              ? "Ver documento"
                              : "Este curso no tiene documento"
                          }
                        >
                          <DocumentTextIcon aria-hidden="true" />
                        </button>
                        <button
                          className="curricia-course-icon-action"
                          type="button"
                          onClick={() => {
                            setAttachmentCourseId(item.id);
                            fileInputRef.current?.click();
                          }}
                          aria-label={`Adjuntar documento a ${item.course.name}`}
                          title="Adjuntar documento"
                        >
                          <PaperClipIcon aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td className="curricia-course-editor-empty" colSpan={6}>
                    No hay cursos que coincidan con la búsqueda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <nav
          className="curricia-course-editor-pagination"
          aria-label="Paginación de cursos"
        >
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((current) => current - 1)}
          >
            Anterior
          </button>
          <span>
            Página {page} de {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((current) => current + 1)}
          >
            Siguiente
          </button>
        </nav>
      </details>
      {viewerAttachment && (
        <div
          className="curricia-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setViewerAttachment(null);
          }}
        >
          <div
            className="curricia-modal curricia-document-viewer-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="course-document-viewer-title"
          >
            <div className="curricia-modal-heading">
              <h2 id="course-document-viewer-title">Visor de documento</h2>
              <button
                className="curricia-icon-button"
                type="button"
                onClick={() => setViewerAttachment(null)}
                aria-label="Cerrar visor"
              >
                <XMarkIcon aria-hidden="true" />
              </button>
            </div>
            <iframe
              title={`Vista previa de ${viewerAttachment.originalName}`}
              src={`/api/curricia/course-documents/${viewerAttachment.id}#page=1&zoom=page-width&navpanes=0&view=FitH`}
            />
          </div>
        </div>
      )}
    </>
  );
}
