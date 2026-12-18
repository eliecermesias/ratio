"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { ArrowsRightLeftIcon, XMarkIcon } from "@heroicons/react/24/outline";
import Swal from "sweetalert2";
import {
  addPrerequisite,
  createCurriculumMapVersion,
  publishCurriculumMap,
  removeCurricularCourse,
  removePrerequisite,
} from "./actions";
import { CourseMovePanel } from "./course-move-panel";
import { CourseEditorModal } from "./course-editor-modal";
import { MapHistoryModal } from "./map-history-modal";

type Course = {
  id: number;
  termNumber: number;
  position: number;
  posX: number | null;
  posY: number | null;
  course: {
    id: number;
    name: string;
    code: string;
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
type Props = {
  editable: boolean;
  program: {
    id: number;
    code: string;
    name: string;
    periodCount: number;
    periodLabel: string;
  };
  summary: {
    credits: number;
    courses: number;
  };
  mapHistory: Array<{
    id: number;
    version: number;
    status: string;
    title: string;
    createdAt: string;
    updatedAt: string;
    courses: number;
    credits: number;
    prerequisites: number;
  }>;
  map: {
    id: number;
    version: number;
    status: string;
    terms: Array<{ id: number; number: number; label: string }>;
    courses: Course[];
    prerequisites: Array<{
      id: number;
      prerequisiteCourseId: number;
      dependentCourseId: number;
    }>;
  } | null;
};

const MallaFlow = dynamic(
  () => import("./malla-flow").then((module) => module.MallaFlow),
  {
    ssr: false,
    loading: () => (
      <div className="curricia-flow-placeholder" role="status">
        Cargando canvas de dependencias…
      </div>
    ),
  },
);

export function MallaBoard({
  editable,
  program,
  map,
  mapHistory,
  summary,
}: Props) {
  const router = useRouter();
  const canEditMap = editable && (!map || map.status === "DRAFT");
  const [modalTerm, setModalTerm] = useState<number | null>(null);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [dependentCourse, setDependentCourse] = useState<Course | null>(null);
  const [selectedPrerequisites, setSelectedPrerequisites] = useState<
    Set<number>
  >(new Set());
  const [prerequisiteTerm, setPrerequisiteTerm] = useState<number | null>(null);
  const [error, setError] = useState("");
  const focusReturn = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    setModalTerm(null);
    setEditingCourse(null);
    setDependentCourse(null);
    setSelectedPrerequisites(new Set());
    setPrerequisiteTerm(null);
    setError("");
  }, [program.id]);
  const terms = Array.from(
    { length: program.periodCount },
    (_, index) => index + 1,
  );
  const coursesByTerm = (term: number) =>
    map?.courses.filter((course) => course.termNumber === term) ?? [];
  const closeModal = () => {
    setModalTerm(null);
    setEditingCourse(null);
    setDependentCourse(null);
    setSelectedPrerequisites(new Set());
    setPrerequisiteTerm(null);
    setError("");
    focusReturn.current?.focus();
  };
  const allCourses = map?.courses ?? [];
  return (
    <section className="curricia-board-section" aria-labelledby="malla-title">
      {!editable && (
        <div className="curricia-board-status" role="status">
          Modo consulta: necesitas una responsabilidad curricular para editar o
          publicar.
        </div>
      )}
      {editable && map?.status === "CURRENT" && (
        <div className="curricia-board-status" role="status">
          Esta malla está publicada y es de solo consulta. Crea una nueva
          versión para editarla.
        </div>
      )}
      <div className="curricia-board-toolbar">
        <div>
          <p className="eyebrow">Programa académico</p>
          <h2 id="malla-title">{program.name}</h2>
        </div>
        <div className="curricia-board-legend">
          <span className="legend-dot" /> Curso configurado{" "}
          <span className="legend-line" /> Prerrequisito
        </div>
      </div>
      {map && (
        <div className="curricia-map-actions">
          <span className={`status-pill status-${map.status.toLowerCase()}`}>
            {map.status === "DRAFT" ? "Malla borrador" : "Malla publicada"}
          </span>
          <MapHistoryModal programName={program.name} maps={mapHistory} />
          {editable && (
            <>
              {map.status === "CURRENT" && (
                <form action={createCurriculumMapVersion}>
                  <input type="hidden" name="programId" value={program.id} />
                  <input type="hidden" name="mapId" value={map.id} />
                  <button
                    className="button button-secondary button-small"
                    type="submit"
                  >
                    Crear versión para editar
                  </button>
                </form>
              )}
              {map.status === "DRAFT" && (
                <form action={publishCurriculumMap}>
                  <input type="hidden" name="programId" value={program.id} />
                  <input type="hidden" name="mapId" value={map.id} />
                  <button className="button button-small" type="submit">
                    Publicar malla
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      )}
      {canEditMap && (
        <div className="curricia-board-help" role="note">
          Doble clic en una columna para crear un curso. También puedes
          enfocarla y pulsar Enter.
        </div>
      )}
      {editable && (
        <div className="curricia-board-actions">
          <button
            className="button button-small"
            type="button"
            onClick={() => {
              setModalTerm(1);
              setError("");
            }}
          >
            Agregar curso a la malla
          </button>
        </div>
      )}
      <div className="curricia-summary-grid" aria-label="Resumen de la malla">
        <div>
          <strong>{summary.courses}</strong>
          <span>Cursos</span>
        </div>
        <div>
          <strong>{summary.credits}</strong>
          <span>Créditos</span>
        </div>
      </div>
      <div className="curricia-board-status" aria-live="polite">
        {map?.prerequisites.length
          ? map.prerequisites.length + " relaciones de prerrequisito"
          : "Sin relaciones de prerrequisito"}
      </div>
      <div
        className="curricia-board-grid"
        role="grid"
        aria-label={"Malla curricular de " + program.name}
        style={{
          gridTemplateColumns:
            "repeat(" + program.periodCount + ", minmax(220px, 1fr))",
        }}
      >
        {terms.map((term) => (
          <div
            className={`curricia-term-column term-tone-${((term - 1) % 6) + 1}`}
            key={term}
            role="gridcell"
            tabIndex={0}
            onDoubleClick={() => canEditMap && setModalTerm(term)}
            onKeyDown={(event) => {
              if (canEditMap && (event.key === "Enter" || event.key === " ")) {
                event.preventDefault();
                setModalTerm(term);
              }
            }}
          >
            <header>
              <span>
                {program.periodLabel} {term}
              </span>
              <small>
                {coursesByTerm(term).reduce(
                  (sum, course) => sum + course.course.credits,
                  0,
                )}{" "}
                créditos
              </small>
            </header>
            <div className="curricia-term-body">
              {coursesByTerm(term).map((item) => (
                <article
                  className="curricia-course-card"
                  key={item.id}
                  draggable={canEditMap}
                  onDoubleClick={() => canEditMap && setEditingCourse(item)}
                >
                  {canEditMap && (
                    <form
                      className="curricia-course-remove"
                      action={async (form) => {
                        const answer = await Swal.fire({
                          title: "¿Eliminar curso?",
                          text: `¿Quieres retirar ${item.course.name} de la malla?`,
                          icon: "warning",
                          showCancelButton: true,
                          confirmButtonText: "Eliminar curso",
                          cancelButtonText: "Cancelar",
                          confirmButtonColor: "#a12e25",
                        });
                        if (!answer.isConfirmed) return;
                        try {
                          await removeCurricularCourse(form);
                          router.refresh();
                          await Swal.fire({
                            icon: "success",
                            title: "Curso eliminado",
                            text: "El curso se retiró de la malla curricular.",
                            timer: 1800,
                            showConfirmButton: false,
                          });
                        } catch (caught) {
                          await Swal.fire({
                            icon: "error",
                            title: "No se eliminó el curso",
                            text:
                              caught instanceof Error
                                ? caught.message
                                : "No fue posible eliminar el curso.",
                            confirmButtonText: "Entendido",
                          });
                        }
                      }}
                    >
                      <input
                        type="hidden"
                        name="programId"
                        value={program.id}
                      />
                      <input type="hidden" name="mapId" value={map?.id ?? ""} />
                      <input type="hidden" name="courseId" value={item.id} />
                      <button
                        className="curricia-course-remove-button"
                        type="submit"
                        aria-label={`Eliminar ${item.course.name}`}
                        title="Eliminar curso"
                      >
                        <XMarkIcon aria-hidden="true" />
                      </button>
                    </form>
                  )}
                  <span className="curricia-course-code">
                    {item.course.code || "Sin código"}
                  </span>
                  <strong>{item.course.name}</strong>
                  <span>
                    {item.course.abbreviation || "Sin sigla"} ·{" "}
                    {item.course.credits} créditos
                  </span>
                  {canEditMap && (
                    <button
                      className="curricia-card-action curricia-card-action-primary"
                      type="button"
                      onClick={() => {
                        setDependentCourse(item);
                        setSelectedPrerequisites(
                          new Set(
                            map?.prerequisites
                              .filter(
                                (relation) =>
                                  relation.dependentCourseId === item.id,
                              )
                              .map(
                                (relation) => relation.prerequisiteCourseId,
                              ) ?? [],
                          ),
                        );
                        setPrerequisiteTerm(null);
                        setError("");
                      }}
                      aria-label={
                        "Gestionar prerrequisitos de " + item.course.name
                      }
                      title="Gestionar prerrequisitos"
                    >
                      <ArrowsRightLeftIcon aria-hidden="true" />
                    </button>
                  )}
                </article>
              ))}
              {canEditMap && coursesByTerm(term).length === 0 && (
                <p className="curricia-term-empty">Doble clic para agregar</p>
              )}
            </div>
          </div>
        ))}
      </div>
      <MallaFlow
        key={`${program.id}-${map?.id ?? 0}-${map?.version ?? 0}-${map?.courses.map((item) => `${item.id}:${item.course.name}:${item.termNumber}:${item.posX ?? ""}:${item.posY ?? ""}`).join("|") ?? "empty"}-${map?.prerequisites.map((item) => `${item.id}:${item.prerequisiteCourseId}:${item.dependentCourseId}`).join("|") ?? ""}`}
        courses={map?.courses ?? []}
        prerequisites={map?.prerequisites ?? []}
        periodCount={program.periodCount}
        periodLabel={program.periodLabel}
        programId={program.id}
        programCode={program.code}
        programName={program.name}
        mapVersion={map?.version ?? 0}
        mapId={map?.id ?? 0}
        editable={canEditMap}
        onCourseDoubleClick={(courseId) => {
          if (!canEditMap || !map) return;
          const course = map.courses.find(
            (item) => String(item.id) === courseId,
          );
          if (course) setEditingCourse(course);
        }}
      />
      {canEditMap && (
        <CourseMovePanel
          courses={map?.courses ?? []}
          programId={program.id}
          mapId={map?.id ?? 0}
          periodCount={program.periodCount}
          periodLabel={program.periodLabel}
          onCreateCourse={() => {
            setModalTerm(1);
            setError("");
          }}
        />
      )}
      {canEditMap && modalTerm !== null && (
        <CourseEditorModal
          programId={program.id}
          periods={terms}
          periodLabel={program.periodLabel}
          termNumber={modalTerm}
          onClose={closeModal}
        />
      )}
      {canEditMap && editingCourse && map && (
        <CourseEditorModal
          programId={program.id}
          mapId={map.id}
          periods={terms}
          periodLabel={program.periodLabel}
          termNumber={editingCourse.termNumber}
          course={editingCourse}
          onClose={closeModal}
        />
      )}
      {dependentCourse && map && (
        <div
          className="curricia-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div
            className="curricia-modal curricia-prerequisite-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="prerequisite-modal-title"
          >
            <div className="curricia-modal-heading">
              <h2 id="prerequisite-modal-title">Gestionar prerrequisitos</h2>
              <button
                className="curricia-icon-button"
                type="button"
                aria-label="Cerrar"
                onClick={closeModal}
              >
                ×
              </button>
            </div>
            {error && (
              <div className="curricia-form-error" role="alert" tabIndex={-1}>
                {error}
              </div>
            )}
            <form
              action={async (form) => {
                try {
                  setError("");
                  await addPrerequisite(form);
                  closeModal();
                } catch (caught) {
                  setError(
                    caught instanceof Error
                      ? caught.message
                      : "No fue posible actualizar los prerrequisitos.",
                  );
                }
              }}
            >
              <input type="hidden" name="programId" value={program.id} />
              <input type="hidden" name="mapId" value={map.id} />
              <input
                type="hidden"
                name="dependentCourseId"
                value={dependentCourse.id}
              />
              {[...selectedPrerequisites]
                .filter(
                  (courseId) =>
                    prerequisiteTerm === null ||
                    allCourses.find((course) => course.id === courseId)
                      ?.termNumber !== prerequisiteTerm,
                )
                .map((courseId) => (
                  <input
                    type="hidden"
                    name="prerequisiteCourseId"
                    value={courseId}
                    key={`selected-${courseId}`}
                  />
                ))}
              <label className="curricia-prerequisite-period-picker">
                Periodo curricular
                <select
                  value={prerequisiteTerm ?? ""}
                  onChange={(event) =>
                    setPrerequisiteTerm(
                      event.target.value ? Number(event.target.value) : null,
                    )
                  }
                >
                  <option value="">Selecciona un periodo</option>
                  {terms.map((term) => (
                    <option value={term} key={term}>
                      {program.periodLabel} {term}
                    </option>
                  ))}
                </select>
              </label>
              <div
                className="curricia-prerequisite-selected"
                aria-label="Prerrequisitos seleccionados"
              >
                {selectedPrerequisites.size === 0 ? (
                  <span className="curricia-prerequisite-selected-empty">
                    Aún no has seleccionado cursos.
                  </span>
                ) : (
                  [...selectedPrerequisites].map((courseId) => {
                    const course = allCourses.find(
                      (item) => item.id === courseId,
                    );
                    if (!course) return null;
                    return (
                      <span
                        className="curricia-prerequisite-chip"
                        key={courseId}
                      >
                        <span>
                          <strong>{course.course.code || "Sin código"}</strong>
                          {course.course.name}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedPrerequisites((current) => {
                              const next = new Set(current);
                              next.delete(courseId);
                              return next;
                            })
                          }
                          aria-label={`Quitar ${course.course.name}`}
                          title="Quitar"
                        >
                          <XMarkIcon aria-hidden="true" />
                        </button>
                      </span>
                    );
                  })
                )}
              </div>
              <div className="curricia-prerequisite-table-wrap">
                <table className="curricia-prerequisite-table">
                  <caption>
                    {prerequisiteTerm === null
                      ? "Selecciona un periodo para mostrar sus cursos"
                      : `Cursos de ${program.periodLabel} ${prerequisiteTerm}`}
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Seleccionar</th>
                      <th scope="col">Código</th>
                      <th scope="col">Curso</th>
                      <th scope="col">Semestre</th>
                    </tr>
                  </thead>
                  <tbody>
                    {prerequisiteTerm === null ? (
                      <tr>
                        <td className="curricia-prerequisite-empty" colSpan={4}>
                          La tabla aparecerá al seleccionar un periodo.
                        </td>
                      </tr>
                    ) : (
                      allCourses
                        .filter(
                          (course) =>
                            course.id !== dependentCourse.id &&
                            course.termNumber === prerequisiteTerm,
                        )
                        .map((course) => (
                          <tr
                            className={
                              selectedPrerequisites.has(course.id)
                                ? "is-selected"
                                : ""
                            }
                            key={course.id}
                          >
                            <td data-label="Seleccionar">
                              <input
                                type="checkbox"
                                name="prerequisiteCourseId"
                                value={course.id}
                                checked={selectedPrerequisites.has(course.id)}
                                onChange={() =>
                                  setSelectedPrerequisites((current) => {
                                    const next = new Set(current);
                                    if (next.has(course.id))
                                      next.delete(course.id);
                                    else next.add(course.id);
                                    return next;
                                  })
                                }
                                aria-label={`Seleccionar ${course.course.name}`}
                              />
                            </td>
                            <td data-label="Código">
                              <strong>
                                {course.course.code || "Sin código"}
                              </strong>
                            </td>
                            <td data-label="Curso">{course.course.name}</td>
                            <td data-label="Semestre">
                              {program.periodLabel} {course.termNumber}
                            </td>
                          </tr>
                        ))
                    )}
                  </tbody>
                </table>
              </div>
              <div className="curricia-modal-actions">
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={closeModal}
                >
                  Cancelar
                </button>
                <button className="button" type="submit">
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <div
        className="curricia-relations"
        aria-label="Relaciones de prerrequisitos"
      >
        {map?.prerequisites.map((relation) => {
          const source = allCourses.find(
            (course) => course.id === relation.prerequisiteCourseId,
          );
          const target = allCourses.find(
            (course) => course.id === relation.dependentCourseId,
          );
          if (!source || !target) return null;
          return (
            <div className="curricia-relation" key={relation.id}>
              <span>{source.course.code}</span>
              <span aria-hidden="true">→</span>
              <span>{target.course.code}</span>
              <form action={removePrerequisite}>
                <input type="hidden" name="programId" value={program.id} />
                <input type="hidden" name="mapId" value={map.id} />
                <input type="hidden" name="relationId" value={relation.id} />
                <button
                  type="submit"
                  aria-label={
                    "Eliminar prerrequisito " +
                    source.course.code +
                    " de " +
                    target.course.code
                  }
                >
                  Eliminar
                </button>
              </form>
            </div>
          );
        })}
      </div>
      <button ref={focusReturn} className="sr-only">
        Volver a la malla
      </button>
    </section>
  );
}
