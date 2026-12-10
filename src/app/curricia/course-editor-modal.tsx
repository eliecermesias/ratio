"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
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
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const selectFile = (file: File | undefined) => {
    if (!file) return;
    setSelectedFile(file);
    if (fileInputRef.current) {
      const transfer = new DataTransfer();
      transfer.items.add(file);
      fileInputRef.current.files = transfer.files;
    }
  };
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
          <div
            className={`curricia-file-dropzone${isDragging ? " is-dragging" : ""}`}
            role="button"
            tabIndex={0}
            aria-label="Adjuntar documento del curso"
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setIsDragging(false);
              selectFile(event.dataTransfer.files[0]);
            }}
          >
            <input
              ref={fileInputRef}
              className="curricia-file-input"
              name="file"
              type="file"
              accept="application/pdf,.pdf,.doc,.docx,.xls,.xlsx"
              onChange={(event) => selectFile(event.currentTarget.files?.[0])}
            />
            <strong>{selectedFile ? selectedFile.name : "Arrastra el archivo aquí"}</strong>
            <span>{selectedFile ? "Haz clic para reemplazarlo" : "o haz clic para seleccionar"}</span>
            <small>PDF, Word o Excel · máximo 20 MB · opcional</small>
          </div>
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
