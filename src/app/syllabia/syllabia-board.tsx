"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SyllabiaEditor, type SyllabiaElementAction, type SyllabiaSavedDefinition } from "./syllabia-editor";
import { SyllabiaDocumentView } from "./syllabia-document-view";
import { DocumentPlusIcon, DocumentTextIcon, PlusCircleIcon } from "@heroicons/react/24/outline";
import Link from "next/link";
import { createSyllabiaCourseDocument } from "./document-actions";

type Course = {
  id: number;
  termNumber: number;
  hasCurricularDocument: boolean;
  document?: { id: number; label: string; content: unknown; references: Array<{ reference: { id: number; type: string; code: string; title: string } }> };
  course: { id: number; name: string; code: string | null; abbreviation: string | null; credits: number };
};

type Definition = {
  id: number;
  courseId: number;
  status: string;
  version: number;
  content: unknown;
  entryProfile: unknown;
  exitProfile: unknown;
  masteryCriteria: unknown;
};

const actions: Array<{ id: SyllabiaElementAction; label: string }> = [
  { id: "alignment", label: "Competencias, RA y relación I/R/A" },
  { id: "description", label: "Descripción y justificación" },
  { id: "objectives", label: "Objetivos del curso" },
  { id: "topics", label: "Temas y subtemas" },
  { id: "methodologies", label: "Metodologías" },
  { id: "activities", label: "Actividades de enseñanza" },
  { id: "evaluation", label: "Evaluación" },
  { id: "entryProfile", label: "Perfil de ingreso" },
  { id: "exitProfile", label: "Perfil de salida" },
  { id: "masteryCriteria", label: "Criterios de dominio" },
  { id: "resources", label: "Recursos y software" },
  { id: "bibliography", label: "Bibliografía" },
  { id: "policies", label: "Políticas del curso" },
];

export function SyllabiaBoard({ programId, mapId, periodLabel, terms, courses, definitions, editable }: { programId: number; mapId: number; periodLabel: string; terms: Array<{ id: number; number: number; label: string }>; courses: Course[]; definitions: Definition[]; editable: boolean }) {
  const [activeCourse, setActiveCourse] = useState<Course | null>(null);
  const [activeAction, setActiveAction] = useState<SyllabiaElementAction | null>(null);
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [documentOpen, setDocumentOpen] = useState(false);
  const [documentCourse, setDocumentCourse] = useState<Course | null>(null);
  const [documentError, setDocumentError] = useState("");
  const [localDefinitions, setLocalDefinitions] = useState(definitions);
  const router = useRouter();
  const definitionByCourse = new Map<number, Definition>();
  for (const definition of localDefinitions) if (!definitionByCourse.has(definition.courseId)) definitionByCourse.set(definition.courseId, definition);
  useEffect(() => { setLocalDefinitions(definitions); setActiveCourse(null); setActiveAction(null); setSelectorOpen(false); setDocumentOpen(false); }, [programId, definitions]);
  const openActions = (course: Course) => { setActiveCourse(course); setActiveAction(null); setDocumentOpen(false); setSelectorOpen(true); };
  const closeModal = () => { setActiveAction(null); setSelectorOpen(false); setDocumentOpen(false); setDocumentCourse(null); setDocumentError(""); };
  const activeDefinition = activeCourse ? definitionByCourse.get(activeCourse.course.id) ?? null : null;
  const handleSaved = (saved: SyllabiaSavedDefinition) => {
    if (!activeCourse) return;
    setLocalDefinitions((current) => {
      const next: Definition = { id: saved.id, courseId: activeCourse.course.id, status: saved.status, version: saved.version, content: saved.content, entryProfile: saved.entryProfile, exitProfile: saved.exitProfile, masteryCriteria: saved.masteryCriteria };
      const existing = current.some((item) => item.id === saved.id);
      return existing ? current.map((item) => item.id === saved.id ? next : item) : [next, ...current];
    });
    closeModal();
    setActiveCourse(null);
    router.refresh();
  };

  return <section className="syllabia-board-section" aria-labelledby="syllabia-map-title">
    <div className="curricia-board-toolbar"><div><p className="eyebrow">Malla curricular</p><h2 id="syllabia-map-title">Contenido por período</h2></div><div className="curricia-board-legend"><span className="legend-dot syllabia-legend-dot" /> Usa los botones de cada curso para agregar elementos</div></div>
    <div className="syllabia-board-help" role="note">La malla se consulta desde CurricIA. SyllabIA agrega contenidos, perfiles y criterios de dominio sin modificar la fuente curricular.</div>
    <div className="curricia-board-grid syllabia-board-grid" role="grid" aria-label="Malla curricular por períodos" style={{ gridTemplateColumns: `repeat(${Math.max(terms.length, 1)}, minmax(220px, 1fr))` }}>
      {terms.map((term, index) => <div className={`curricia-term-column term-tone-${(index % 6) + 1} syllabia-term-column`} key={term.id} role="gridcell"><header><span>{periodLabel} {term.number}</span><small>{courses.filter((course) => course.termNumber === term.number).reduce((sum, course) => sum + course.course.credits, 0)} créditos</small></header><div className="curricia-term-body">{courses.filter((course) => course.termNumber === term.number).map((course) => {
        const definition = definitionByCourse.get(course.course.id);
        const isActive = activeCourse?.course.id === course.course.id;
        return <article className={`curricia-course-card syllabia-course-card ${isActive ? "is-active" : ""}`} key={course.id} tabIndex={0} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openActions(course); } }}>
          <span className="curricia-course-code">{course.course.code || "Sin código"}</span>
          <strong>{course.course.name}</strong>
          <span>{course.course.abbreviation || "Sin sigla"} · {course.course.credits} créditos</span>
          <span className={`syllabia-course-status ${definition ? "is-defined" : ""}`}>{definition ? `Syllabus v${definition.version} · ${definition.status === "PUBLISHED" ? "Publicado" : "Borrador"}` : "Sin syllabus"}</span>
          <div className="syllabia-card-buttons">{course.hasCurricularDocument ? <><button className="curricia-card-action curricia-card-action-primary" type="button" onClick={() => openActions(course)} disabled={!editable} aria-label="Agregar elementos" data-tooltip="Agregar elementos" title="Agregar elementos"><PlusCircleIcon aria-hidden="true" /></button><button className="curricia-card-action curricia-card-action-primary" type="button" onClick={() => { setActiveCourse(course); setSelectorOpen(false); setActiveAction(null); setDocumentOpen(true); }} aria-label="Ver documento" data-tooltip="Ver documento" title="Ver documento"><DocumentTextIcon aria-hidden="true" /></button></> : <Link className="curricia-card-action curricia-card-action-primary" href="#" onClick={(event) => { event.preventDefault(); setDocumentError(""); setDocumentCourse(course); }} aria-label={`Crear documento curricular de ${course.course.name}`} data-tooltip="Crear documento curricular" title="Crear documento curricular"><DocumentPlusIcon aria-hidden="true" /></Link>}</div>
        </article>;
      })}{courses.filter((course) => course.termNumber === term.number).length === 0 && <p className="curricia-term-empty">Sin cursos en este período</p>}</div></div>)}
    </div>
    {activeCourse && selectorOpen && <div className="curricia-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeModal(); }}><div className="curricia-modal syllabia-selector-modal" role="dialog" aria-modal="true" aria-labelledby="syllabia-selector-title"><div className="curricia-modal-heading"><div><p className="eyebrow">Agregar al syllabus</p><h2 id="syllabia-selector-title">Selecciona el elemento</h2></div><button className="curricia-icon-button" type="button" aria-label="Cerrar selector de elementos" onClick={closeModal}>×</button></div><p className="syllabia-modal-source">{activeCourse.course.name} · {activeCourse.course.code || "Sin código"}</p><label className="syllabia-selector-field">Elemento a agregar<select defaultValue="" onChange={(event) => { const action = event.target.value as SyllabiaElementAction; if (!action) return; setSelectorOpen(false); setActiveAction(action); }}><option value="" disabled>Selecciona una opción</option>{actions.map((action) => <option key={action.id} value={action.id}>{action.label}</option>)}</select></label><p className="syllabia-selector-hint">Al seleccionar una opción se abrirá su formulario. Datos generales, competencias y RA se consultan en CurricIA; agenda y espacios se gestionan en PlanIA.</p></div></div>}
    {activeCourse && activeAction && <div className="curricia-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeModal(); }}><div className="curricia-modal syllabia-element-modal" role="dialog" aria-modal="true" aria-labelledby="syllabia-element-modal-title"><div className="curricia-modal-heading"><div><p className="eyebrow">Agregar elemento al syllabus</p><h2 id="syllabia-element-modal-title">{actions.find((action) => action.id === activeAction)?.label}</h2></div><button className="curricia-icon-button" type="button" aria-label="Cerrar modal de elemento" onClick={closeModal}>×</button></div><p className="syllabia-modal-source">{activeCourse.course.name} · {activeCourse.course.code || "Sin código"}</p><SyllabiaEditor programId={programId} courseId={activeCourse.course.id} definition={activeDefinition} references={activeCourse.document?.references.map(({ reference }) => reference) ?? []} modalAction={activeAction} editable={editable} onSaved={handleSaved} /></div></div>}
    {activeCourse && documentOpen && activeCourse.document && <SyllabiaDocumentView course={activeCourse.course} document={activeCourse.document} definition={activeDefinition} editable={editable} onClose={closeModal} />}
    {documentCourse && <div className="curricia-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeModal(); }}><div className="curricia-modal curricia-document-create-modal" role="dialog" aria-modal="true" aria-labelledby="syllabia-create-document-title"><div className="curricia-modal-heading"><div><p className="eyebrow">SyllabIA · Documento del curso</p><h2 id="syllabia-create-document-title">{documentCourse.hasCurricularDocument ? "Documento curricular" : "Caracterización del curso"}</h2></div><button className="curricia-icon-button" type="button" aria-label="Cerrar" onClick={closeModal}>×</button></div><p className="curricia-modal-source">{documentCourse.course.code || "Sin código"} · {documentCourse.course.name}</p>{documentError && <div className="curricia-form-error" role="alert">{documentError}</div>}{documentCourse.hasCurricularDocument ? <p className="syllabia-selector-hint">El documento ya existe. Puedes agregar sus elementos desde la tarjeta.</p> : <form action={async (form) => { try { setDocumentError(""); await createSyllabiaCourseDocument(form); closeModal(); router.refresh(); } catch (caught) { setDocumentError(caught instanceof Error ? caught.message : "No fue posible crear el documento."); } }}><input type="hidden" name="programId" value={programId} /><input type="hidden" name="mapId" value={mapId} /><input type="hidden" name="courseId" value={documentCourse.id} /><input type="hidden" name="label" value="Microcurrículo" /><div className="syllabia-characterization-grid"><label>Nivel de formación<select name="formationLevel" required><option value="">Selecciona</option><option value="TECNICO">Técnico</option><option value="TECNOLOGICO">Tecnológico</option><option value="UNIVERSITARIO">Universitario</option><option value="ESPECIALIZACION">Especialización</option><option value="ESPECIALIZACION_MEDICA">Especialización médica</option><option value="MAESTRIA">Maestría</option><option value="DOCTORADO">Doctorado</option></select></label><label>Carácter del curso<select name="courseNature" required><option value="">Selecciona</option><option value="OBLIGATORIO">Obligatorio</option><option value="ELECTIVO">Electivo</option></select></label><label>Habilitable<select name="habilitable" required><option value="">Selecciona</option><option value="SI">Sí</option><option value="NO">No</option></select></label><label>Nota mínima habilitable<input name="minimumHabilitationGrade" inputMode="decimal" placeholder="Ej. 2.0" /></label><label>Homologable<select name="homologable" required><option value="">Selecciona</option><option value="SI">Sí</option><option value="NO">No</option></select></label><label>Modalidad<select name="modality" required><option value="">Selecciona</option><option value="TEORICO">Teórico</option><option value="TEORICO_PRACTICO">Teórico-práctico</option><option value="PRACTICO">Práctico</option></select></label><label>Horas con acompañamiento docente<input name="teacherAccompanimentHours" type="number" min="0" required /></label><label>Horas de trabajo independiente<input name="independentWorkHours" type="number" min="0" required /></label></div><p className="syllabia-selector-hint">Facultad, programa, curso, código y créditos se toman de CurricIA.</p><div className="curricia-modal-actions"><button className="button button-secondary" type="button" onClick={closeModal}>Cancelar</button><button className="button" type="submit">Crear documento</button></div></form>}</div></div>}
  </section>;
}
