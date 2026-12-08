"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Swal from "sweetalert2";
import { createCurricularCourse, updateCurricularCourse } from "./actions";

type Course = {
  id: number;
  termNumber: number;
  course: {
    name: string;
    code: string;
    abbreviation: string | null;
    credits: number;
    attachment: { id: number; originalName: string } | null;
  };
};

export function CourseEditorModal({
  programId,
  periods,
  periodLabel,
  mapId,
  termNumber,
  course,
  onClose,
}: {
  programId: number;
  periods: number[];
  periodLabel: string;
  mapId?: number;
  termNumber: number;
  course?: Course | null;
  onClose: () => void;
}) {
  const [error, setError] = useState("");
  const router = useRouter();
  return (
    <div
      className="curricia-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="curricia-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="course-modal-title"
      >
        <div className="curricia-modal-heading">
          <h2 id="course-modal-title">
            {course ? "Editar curso" : "Crear curso"}
          </h2>
          <button
            className="curricia-icon-button"
            type="button"
            aria-label="Cerrar"
            onClick={onClose}
          >
            ×
          </button>
        </div>
        {error && (
          <div className="curricia-form-error" role="alert">
            {error}
          </div>
        )}
        <form
          action={async (form) => {
            try {
              setError("");
              if (course) await updateCurricularCourse(form);
              else await createCurricularCourse(form);
              onClose();
              await router.refresh();
              await Swal.fire({
                icon: "success",
                title: course ? "Curso actualizado" : "Curso creado",
                text: course
                  ? "Los cambios se guardaron en la malla curricular."
                  : "El curso se agregó a la malla curricular.",
                timer: 1800,
                showConfirmButton: false,
              });
            } catch (caught) {
              const message =
                caught instanceof Error
                  ? caught.message
                  : "No fue posible guardar el curso.";
              setError(message);
              await Swal.fire({
                icon: "error",
                title: "No se guardó el curso",
                text: message,
                confirmButtonText: "Entendido",
              });
            }
          }}
        >
          <input type="hidden" name="programId" value={programId} />
          {course && (
            <>
              <input type="hidden" name="mapId" value={mapId ?? ""} />
              <input type="hidden" name="courseId" value={course.id} />
            </>
          )}
          <label>
            Período curricular
            <select name="termNumber" defaultValue={termNumber}>
              {periods.map((period) => (
                <option value={period} key={period}>
                  {periodLabel} {period}
                </option>
              ))}
            </select>
          </label>
          <label>
            Nombre del curso
            <input
              name="name"
              defaultValue={course?.course.name}
              required
              autoFocus
            />
          </label>
          <label>
            Código <span className="field-optional">opcional</span>
            <input
              name="code"
              defaultValue={
                course?.course.code === "Sin código" ? "" : course?.course.code
              }
            />
          </label>
          <label>
            Sigla <span className="field-optional">opcional</span>
            <input
              name="abbreviation"
              defaultValue={course?.course.abbreviation ?? ""}
            />
          </label>
          <label>
            Créditos
            <input
              name="credits"
              type="number"
              min="1"
              max="30"
              inputMode="numeric"
              defaultValue={course?.course.credits}
              required
            />
          </label>
          <label>
            Documento del curso{" "}
            <span className="field-optional">
              PDF, Word o Excel · máximo 20 MB
            </span>
            <input
              name="file"
              type="file"
              accept="application/pdf,.pdf,.doc,.docx,.xls,.xlsx"
            />
          </label>
          {course?.course.attachment && (
            <p className="curricia-file-current">
              Documento actual:{" "}
              <strong>{course.course.attachment.originalName}</strong>. Adjunta
              otro para reemplazarlo.
            </p>
          )}
          <div className="curricia-modal-actions">
            <button
              className="button button-secondary"
              type="button"
              onClick={onClose}
            >
              Cancelar
            </button>
            <button className="button" type="submit">
              {course ? "Guardar cambios" : "Crear curso"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
