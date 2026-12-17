"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SyllabiaEditor, type SyllabiaElementAction, type SyllabiaSavedDefinition } from "./syllabia-editor";
import { SyllabiaDocumentView } from "./syllabia-document-view";
import { DocumentPlusIcon, DocumentTextIcon, PencilSquareIcon, PlusCircleIcon } from "@heroicons/react/24/outline";
import Link from "next/link";
import { createSyllabiaCourseDocument } from "./document-actions";
import { AcademicReferenceConfigModal } from "../curricia/academic-reference-config-modal";
import { normalizeSyllabiaElementCodes, syllabiaElementOptions, type SyllabiaElementCode } from "@/lib/syllabia/elements";

type Course = {
  id: number;
  termNumber: number;
  termDurationWeeks?: number | null;
  hasCurricularDocument: boolean;
  document?: { id: number; label: string; content: unknown; references: Array<{ reference: { id: number; type: string; code: string; title: string; titleEnglish?: string | null; scopeLabel?: string | null; origin?: string; scope?: string; version?: number; status?: string; immutable?: boolean; framework?: { code: string; version: string; name: string } | null } }> };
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
  activities: Array<{ id: number; activityTypeId: number; activityTypeVersion: number; name: string; description: string | null; modality: string | null; dedicationMinutes: number | null; position: number; status: string; references: Array<{ referenceId: number }> }>;
};

type ReferenceSummary = { type: string; status?: string; isActive?: boolean };

function hasMeaningfulValue(value: unknown): boolean {
  if (typeof value === "string") return value.replace(/<[^>]*>/g, "").trim().length > 0;
  if (Array.isArray(value)) return value.some(hasMeaningfulValue);
  if (value && typeof value === "object") return Object.entries(value).some(([key, child]) => key !== "id" && key !== "position" && hasMeaningfulValue(child));
  return Boolean(value);
}

type Completion = { className: string; label: string; percent: number; missing: string[] };

function completionFor(definition: Definition | undefined, references: ReferenceSummary[], enabledElements: SyllabiaElementCode[]): Completion {
  if (!definition) return { className: "is-completion-empty", label: "Sin diligenciar", percent: 0, missing: ["Crear syllabus"] };
  const content = definition.content && typeof definition.content === "object" && !Array.isArray(definition.content) ? definition.content as Record<string, unknown> : {};
  const enabled = new Set(enabledElements);
  const checks = ([
    ["description", "Descripción", hasMeaningfulValue(content.description)],
    ["justification", "Justificación", hasMeaningfulValue(content.justification)],
    ["objectives", "Objetivos del curso", hasMeaningfulValue(content.objectives) && hasMeaningfulValue(content.specificObjectives)],
    ["topics", "Temas y subtemas", hasMeaningfulValue(content.topics)],
    ["methodologies", "Metodologías", hasMeaningfulValue(content.methodologies)],
    ["evaluation", "Evaluación", hasMeaningfulValue(content.evaluation)],
    ["entryProfile", "Perfil de ingreso", hasMeaningfulValue(definition.entryProfile)],
    ["exitProfile", "Perfil de salida", hasMeaningfulValue(definition.exitProfile)],
    ["masteryCriteria", "Criterios de dominio", hasMeaningfulValue(definition.masteryCriteria)],
    ["agenda", "Agenda", hasMeaningfulValue(content.agenda)],
    ["resources", "Recursos y software", hasMeaningfulValue(content.resources)],
    ["bibliography", "Bibliografía", hasMeaningfulValue(content.bibliography)],
    ["policies", "Políticas del curso", hasMeaningfulValue(content.policies)],
  ] as Array<[SyllabiaElementCode, string, boolean]>).filter(([code]) => enabled.has(code));
  const hasCompetencyAndOutcomeCatalog = references.some((reference) => reference.type === "COMPETENCY" && (reference.isActive ?? reference.status !== "RETIRED")) && references.some((reference) => reference.type === "RA" && (reference.isActive ?? reference.status !== "RETIRED"));
  if (enabled.has("curricularRelations") && hasCompetencyAndOutcomeCatalog) checks.push(["curricularRelations", "Relaciones Competencia / RA", hasMeaningfulValue(content.competencyRaRelations)]);
  if (enabled.has("pendingRelations")) checks.push(["pendingRelations", "Objetivos educacionales", true]);
  if (checks.length === 0) return { className: "is-completion-complete", label: "Configurado", percent: 100, missing: [] };
  const completed = checks.filter(([, , isComplete]) => isComplete).length;
  const missing = checks.filter(([, , isComplete]) => !isComplete).map(([, label]) => label);
  const percent = Math.round((completed / checks.length) * 100);
  return completed === 0 ? { className: "is-completion-empty", label: "Sin diligenciar", percent, missing } : completed === checks.length ? { className: "is-completion-complete", label: "Completo", percent, missing } : { className: "is-completion-partial", label: "En progreso", percent, missing };
}

const curricularRelationsLabel = "Competencias y Resultados de Aprendizaje";
const actions: Array<{ id: SyllabiaElementAction; label: string }> = syllabiaElementOptions.map((option) => ({ id: option.code, label: option.code === "curricularRelations" ? curricularRelationsLabel : option.label }));

export function SyllabiaBoard({ programId, mapId, periodLabel, terms, courses, definitions, activityTypes, curricularReferences, syllabiaElements, editable }: { programId: number; mapId: number; periodLabel: string; terms: Array<{ id: number; number: number; label: string }>; courses: Course[]; definitions: Definition[]; activityTypes: Array<{ id: number; baseCode: string; code?: string | null; label: string; category?: string | null; description?: string | null; mainCompetence?: string | null; version: number; status: string; institutionId?: number | null }>; curricularReferences: Array<{ id: number; type: string; code: string; title: string; titleEnglish?: string | null; scopeLabel?: string | null; origin: string; scope: string; version: number; status: string; immutable: boolean; isActive?: boolean }>; syllabiaElements?: unknown; editable: boolean }) {
  const [activeCourse, setActiveCourse] = useState<Course | null>(null);
  const [activeAction, setActiveAction] = useState<SyllabiaElementAction | null>(null);
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [documentOpen, setDocumentOpen] = useState(false);
  const [characterizationOpen, setCharacterizationOpen] = useState(false);
  const [documentCourse, setDocumentCourse] = useState<Course | null>(null);
  const [documentError, setDocumentError] = useState("");
  const [academicConfigOpen, setAcademicConfigOpen] = useState(false);
  const [localActivityTypes, setLocalActivityTypes] = useState(activityTypes);
  const [localDefinitions, setLocalDefinitions] = useState(definitions);
  const enabledElements = normalizeSyllabiaElementCodes(syllabiaElements);
  const visibleActions = actions.filter((action) => enabledElements.includes(action.id));
  const router = useRouter();
  const definitionByCourse = new Map<number, Definition>();
  for (const definition of localDefinitions) if (!definitionByCourse.has(definition.courseId)) definitionByCourse.set(definition.courseId, definition);
  useEffect(() => { setLocalDefinitions(definitions); setLocalActivityTypes(activityTypes); setActiveCourse(null); setActiveAction(null); setSelectorOpen(false); setDocumentOpen(false); setCharacterizationOpen(false); setAcademicConfigOpen(false); }, [activityTypes, programId, definitions]);
  const openActions = (course: Course) => { setActiveCourse(course); setActiveAction(null); setDocumentOpen(false); setSelectorOpen(true); };
  const closeModal = () => { setActiveAction(null); setSelectorOpen(false); setDocumentOpen(false); setCharacterizationOpen(false); setDocumentCourse(null); setDocumentError(""); };
  const activeDefinition = activeCourse ? definitionByCourse.get(activeCourse.course.id) ?? null : null;
  const handleSaved = (saved: SyllabiaSavedDefinition) => {
    if (!activeCourse) return;
    setLocalDefinitions((current) => {
      const next: Definition = { id: saved.id, courseId: activeCourse.course.id, status: saved.status, version: saved.version, content: saved.content, entryProfile: saved.entryProfile, exitProfile: saved.exitProfile, masteryCriteria: saved.masteryCriteria, activities: [] };
      const existing = current.some((item) => item.id === saved.id);
      return existing ? current.map((item) => item.id === saved.id ? next : item) : [next, ...current];
    });
    closeModal();
    setActiveCourse(null);
    router.refresh();
  };

  return <section className="syllabia-board-section" aria-labelledby="syllabia-map-title">
    <div className="curricia-board-toolbar"><div><p className="eyebrow">Malla curricular</p><h2 id="syllabia-map-title">Contenido por período</h2></div><div className="curricia-board-legend"><span className="legend-dot syllabia-legend-dot" /> Usa los botones de cada curso para agregar elementos</div></div>
    <div className="syllabia-board-actions">
      <button className="button button-secondary button-small" type="button" onClick={() => setAcademicConfigOpen(true)} aria-haspopup="dialog">Configuración académica</button>
      <span>Fuente curricular del programa</span>
    </div>
    <div className="syllabia-board-help" role="note">La malla se consulta desde CurricIA. SyllabIA agrega contenidos, perfiles y criterios de dominio sin modificar la fuente curricular.</div>
    <div className="curricia-board-grid syllabia-board-grid" role="grid" aria-label="Malla curricular por períodos" style={{ gridTemplateColumns: `repeat(${Math.max(terms.length, 1)}, minmax(220px, 1fr))` }}>
      {terms.map((term, index) => <div className={`curricia-term-column term-tone-${(index % 6) + 1} syllabia-term-column`} key={term.id} role="gridcell"><header><span>{periodLabel} {term.number}</span><small>{courses.filter((course) => course.termNumber === term.number).reduce((sum, course) => sum + course.course.credits, 0)} créditos</small></header><div className="curricia-term-body">{courses.filter((course) => course.termNumber === term.number).map((course) => {
        const definition = definitionByCourse.get(course.course.id);
        const isActive = activeCourse?.course.id === course.course.id;
        const completion = completionFor(definition, curricularReferences, enabledElements);
        return <article className={`curricia-course-card syllabia-course-card ${completion.className} ${isActive ? "is-active" : ""}`} key={course.id} tabIndex={0} data-completion={completion.label.toLocaleLowerCase()} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openActions(course); } }}>
          <span className="curricia-course-code">{course.course.code || "Sin código"}</span>
          <strong>{course.course.name}</strong>
          <span>{course.course.abbreviation || "Sin sigla"} · {course.course.credits} créditos</span>
          <span className={`syllabia-course-status ${definition ? "is-defined" : ""}`} aria-label={`Completitud del syllabus: ${completion.label}, ${completion.percent}%`} title={completion.missing.length ? `Falta completar: ${completion.missing.join(" · ")}` : "Configuración completa"}>{definition ? `Syllabus v${definition.version} · ${definition.status === "PUBLISHED" ? "Publicado" : "Borrador"}` : "Sin syllabus"} · {completion.label} ({completion.percent}%)</span>
          {completion.missing.length > 0 && <small className="syllabia-course-missing">Falta: {completion.missing.join(" · ")}</small>}
          <div className="syllabia-card-buttons">{course.hasCurricularDocument ? <><button className="curricia-card-action curricia-card-action-primary" type="button" disabled={!editable} onClick={() => { setActiveCourse(course); setSelectorOpen(false); setActiveAction(null); setDocumentOpen(false); setCharacterizationOpen(true); }} aria-label="Editar caracterización" data-tooltip="Editar caracterización" title="Editar caracterización"><PencilSquareIcon aria-hidden="true" /></button><button className="curricia-card-action curricia-card-action-primary" type="button" onClick={() => openActions(course)} disabled={!editable} aria-label="Agregar elementos" data-tooltip="Agregar elementos" title="Agregar elementos"><PlusCircleIcon aria-hidden="true" /></button><button className="curricia-card-action curricia-card-action-primary" type="button" onClick={() => { setActiveCourse(course); setSelectorOpen(false); setActiveAction(null); setCharacterizationOpen(false); setDocumentOpen(true); }} aria-label="Ver documento" data-tooltip="Ver documento" title="Ver documento"><DocumentTextIcon aria-hidden="true" /></button></> : <Link className="curricia-card-action curricia-card-action-primary" href="#" onClick={(event) => { event.preventDefault(); setDocumentError(""); setDocumentCourse(course); }} aria-label={`Crear documento curricular de ${course.course.name}`} data-tooltip="Crear documento curricular" title="Crear documento curricular"><DocumentPlusIcon aria-hidden="true" /></Link>}</div>
        </article>;
      })}{courses.filter((course) => course.termNumber === term.number).length === 0 && <p className="curricia-term-empty">Sin cursos en este período</p>}</div></div>)}
    </div>
    {activeCourse && selectorOpen && <div className="curricia-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeModal(); }}><div className="curricia-modal syllabia-selector-modal" role="dialog" aria-modal="true" aria-labelledby="syllabia-selector-title"><div className="curricia-modal-heading"><div><p className="eyebrow">Agregar al syllabus</p><h2 id="syllabia-selector-title">Selecciona el elemento</h2></div><button className="curricia-icon-button" type="button" aria-label="Cerrar selector de elementos" onClick={closeModal}>×</button></div><p className="syllabia-modal-source">{activeCourse.course.name} · {activeCourse.course.code || "Sin código"}</p><label className="syllabia-selector-field">Elemento a agregar<select defaultValue="" onChange={(event) => { const action = event.target.value as SyllabiaElementAction; if (!action) return; setSelectorOpen(false); setActiveAction(action); }}><option value="" disabled>Selecciona una opción</option>{visibleActions.map((action) => <option key={action.id} value={action.id}>{action.label}</option>)}</select></label><p className="syllabia-selector-hint">Al seleccionar una opción se abrirá su formulario. Las referencias curriculares del programa se configuran aquí en SyllabIA; la agenda académica y los espacios se gestionan en PlanIA.</p></div></div>}
    {activeCourse && activeAction && <div className="curricia-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeModal(); }}><div className={`curricia-modal syllabia-element-modal${activeAction === "objectives" ? " syllabia-objectives-modal" : ""}${activeAction === "topics" ? " syllabia-topics-modal" : ""}${activeAction === "methodologies" ? " syllabia-methodologies-modal" : ""}${activeAction === "agenda" ? " syllabia-agenda-modal" : ""}${activeAction === "evaluation" ? " syllabia-evaluation-modal" : ""}`} role="dialog" aria-modal="true" aria-labelledby="syllabia-element-modal-title"><div className="curricia-modal-heading"><div><p className="eyebrow">Agregar elemento al syllabus</p><h2 id="syllabia-element-modal-title">{visibleActions.find((action) => action.id === activeAction)?.label}</h2></div><button className="curricia-icon-button" type="button" aria-label="Cerrar modal de elemento" onClick={closeModal}>×</button></div><p className="syllabia-modal-source">{activeCourse.course.name} · {activeCourse.course.code || "Sin código"}</p><SyllabiaEditor programId={programId} courseId={activeCourse.course.id} definition={activeDefinition} references={curricularReferences} activityTypes={localActivityTypes} modalAction={activeAction} editable={editable} weekCount={activeCourse.termDurationWeeks} onSaved={handleSaved} onCancel={closeModal} /></div></div>}
    {activeCourse && documentOpen && activeCourse.document && <SyllabiaDocumentView course={activeCourse.course} document={activeCourse.document} programReferences={curricularReferences} strategyTypes={localActivityTypes} syllabiaElements={syllabiaElements} definition={activeDefinition} editable={editable} onClose={closeModal} />}
    {activeCourse && characterizationOpen && activeCourse.document && <SyllabiaDocumentView course={activeCourse.course} document={activeCourse.document} programReferences={curricularReferences} definition={activeDefinition} characterizationOnly editable={editable} onClose={closeModal} />}
    {documentCourse && <div className="curricia-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeModal(); }}><div className="curricia-modal curricia-document-create-modal" role="dialog" aria-modal="true" aria-labelledby="syllabia-create-document-title"><div className="curricia-modal-heading"><div><p className="eyebrow">SyllabIA · Documento del curso</p><h2 id="syllabia-create-document-title">{documentCourse.hasCurricularDocument ? "Documento curricular" : "Caracterización del curso"}</h2></div><button className="curricia-icon-button" type="button" aria-label="Cerrar" onClick={closeModal}>×</button></div><p className="curricia-modal-source">{documentCourse.course.code || "Sin código"} · {documentCourse.course.name}</p>{documentError && <div className="curricia-form-error" role="alert">{documentError}</div>}{documentCourse.hasCurricularDocument ? <p className="syllabia-selector-hint">El documento ya existe. Puedes agregar sus elementos desde la tarjeta.</p> : <form action={async (form) => { try { setDocumentError(""); await createSyllabiaCourseDocument(form); closeModal(); router.refresh(); } catch (caught) { setDocumentError(caught instanceof Error ? caught.message : "No fue posible crear el documento."); } }}><input type="hidden" name="programId" value={programId} /><input type="hidden" name="mapId" value={mapId} /><input type="hidden" name="courseId" value={documentCourse.id} /><input type="hidden" name="label" value="Microcurrículo" /><div className="syllabia-characterization-grid"><label>Nivel de formación<select name="formationLevel" required><option value="">Selecciona</option><option value="TECNICO">Técnico</option><option value="TECNOLOGICO">Tecnológico</option><option value="UNIVERSITARIO">Universitario</option><option value="ESPECIALIZACION">Especialización</option><option value="ESPECIALIZACION_MEDICA">Especialización médica</option><option value="MAESTRIA">Maestría</option><option value="DOCTORADO">Doctorado</option></select></label><label>Carácter del curso<select name="courseNature" required><option value="">Selecciona</option><option value="OBLIGATORIO">Obligatorio</option><option value="ELECTIVO">Electivo</option></select></label><label>Habilitable<select name="habilitable" required><option value="">Selecciona</option><option value="SI">Sí</option><option value="NO">No</option></select></label><label>Nota mínima habilitable<input name="minimumHabilitationGrade" inputMode="decimal" placeholder="Ej. 2.0" /></label><label>Homologable<select name="homologable" required><option value="">Selecciona</option><option value="SI">Sí</option><option value="NO">No</option></select></label><label>Modalidad<select name="modality" required><option value="">Selecciona</option><option value="TEORICO">Teórico</option><option value="TEORICO_PRACTICO">Teórico-práctico</option><option value="PRACTICO">Práctico</option></select></label><label>Horas con acompañamiento docente<input name="teacherAccompanimentHours" type="number" min="0" required /></label><label>Horas de trabajo independiente<input name="independentWorkHours" type="number" min="0" required /></label></div><p className="syllabia-selector-hint">Facultad, programa, curso, código y créditos se toman de CurricIA.</p><div className="curricia-modal-actions"><button className="button button-secondary" type="button" onClick={closeModal}>Cancelar</button><button className="button" type="submit">Crear documento</button></div></form>}</div></div>}
    {academicConfigOpen && <AcademicReferenceConfigModal programId={programId} programName="Configuración académica del programa" references={curricularReferences} activityTypes={localActivityTypes} editable={editable} onActivityTypeSaved={(type) => setLocalActivityTypes((current) => [...current.filter((item) => item.baseCode !== type.baseCode), type])} onClose={() => setAcademicConfigOpen(false)} />}
  </section>;
}
