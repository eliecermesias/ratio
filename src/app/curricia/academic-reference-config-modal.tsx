"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { useRouter } from "next/navigation";
import { createProgramAcademicReference, setProgramAcademicReferenceActive, updateProgramAcademicReference } from "./academic-reference-actions";
import { ActivityTypeConfigGrid } from "../syllabia/activity-type-config-modal";

type Reference = { id: number; type: string; code: string; title: string; titleEnglish?: string | null; scopeLabel?: string | null; origin: string; scope: string; version: number; status: string; immutable: boolean; isActive?: boolean };
type ActivityType = { id: number; baseCode: string; code?: string | null; label: string; category?: string | null; description?: string | null; mainCompetence?: string | null; version: number; status: string; institutionId?: number | null };
type Section = "PEO" | "COMPETENCY" | "RA" | "FRAMEWORK_CRITERION" | "SYLLABIA_ELEMENTS";
type SortKey = "code" | "title" | "status";
type Props = { programId: number; programName: string; references: Reference[]; activityTypes: ActivityType[]; editable: boolean; onActivityTypeSaved: (type: ActivityType) => void; onClose: () => void };

const sectionLabels: Record<Section, string> = { PEO: "Objetivo del programa (PEO)", COMPETENCY: "Competencias / CA", RA: "Resultados de aprendizaje (RA)", FRAMEWORK_CRITERION: "Marcos externos", SYLLABIA_ELEMENTS: "Estrategias de enseñanza y aprendizaje" };
const addLabels: Record<Exclude<Section, "SYLLABIA_ELEMENTS">, string> = { PEO: "Agregar/PEO", COMPETENCY: "Agregar/CA", RA: "Agregar/RA", FRAMEWORK_CRITERION: "Agregar marco" };
const scopeLabels: Record<string, string> = { INSTITUTION: "Universidad", FACULTY: "Facultad", PROGRAM: "Programa", COURSE: "Curso", DOCUMENT: "Documento" };

function compare(a: string, b: string) {
  return a.localeCompare(b, "es", { numeric: true, sensitivity: "base" });
}

export function AcademicReferenceConfigModal({ programId, programName, references, activityTypes, editable, onActivityTypeSaved, onClose }: Props) {
  const router = useRouter();
  const firstField = useRef<HTMLTextAreaElement | null>(null);
  const [section, setSection] = useState<Section>("PEO");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftTitleEnglish, setDraftTitleEnglish] = useState("");
  const [draftScopeLabel, setDraftScopeLabel] = useState("");
  const [localReferences, setLocalReferences] = useState(references);
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("code");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    firstField.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const items = section === "SYLLABIA_ELEMENTS" ? [] : localReferences.filter((reference) => reference.type === section);
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filteredItems = items.filter((reference) => !normalizedQuery || [reference.code, reference.title, reference.titleEnglish ?? "", reference.scopeLabel ?? "", reference.origin].some((value) => value.toLocaleLowerCase().includes(normalizedQuery)));
  const sortedItems = [...filteredItems].sort((a, b) => {
    const left = sortKey === "code" ? a.code : sortKey === "title" ? a.title : a.status;
    const right = sortKey === "code" ? b.code : sortKey === "title" ? b.title : b.status;
    return compare(left, right) * (sortDirection === "asc" ? 1 : -1);
  });
  const pageCount = Math.max(1, Math.ceil(sortedItems.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageItems = sortedItems.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const firstResult = sortedItems.length ? (currentPage - 1) * pageSize + 1 : 0;
  const lastResult = Math.min(currentPage * pageSize, sortedItems.length);
  const columnCount = section === "PEO" ? 6 : 5;

  const changeSection = (nextSection: Section) => { setSection(nextSection); setEditingId(null); setQuery(""); setPage(1); };
  const changeQuery = (value: string) => { setQuery(value); setPage(1); };
  const changePageSize = (value: number) => { setPageSize(value); setPage(1); };
  const changeSort = (nextKey: SortKey) => {
    if (sortKey === nextKey) setSortDirection((current) => current === "asc" ? "desc" : "asc");
    else { setSortKey(nextKey); setSortDirection("asc"); }
    setPage(1);
  };
  const sortIndicator = (key: SortKey) => sortKey === key ? (sortDirection === "asc" ? "↑" : "↓") : "↕";
  const sortableHeader = (key: SortKey, label: string) => <th aria-sort={sortKey === key ? sortDirection === "asc" ? "ascending" : "descending" : "none"}><button className="curricia-academic-reference-sort" type="button" onClick={() => changeSort(key)}>{label}<span aria-hidden="true">{sortIndicator(key)}</span></button></th>;

  const beginEdit = (reference: Reference) => { setEditingId(reference.id); setDraftTitle(reference.title); setDraftTitleEnglish(reference.titleEnglish ?? ""); setDraftScopeLabel(reference.scopeLabel ?? ""); setError(""); };
  const saveEdit = async (reference: Reference) => {
    const form = new FormData();
    form.set("referenceId", String(reference.id)); form.set("title", draftTitle); form.set("titleEnglish", draftTitleEnglish); form.set("scopeLabel", draftScopeLabel);
    try {
      setError(""); await updateProgramAcademicReference(form);
      setLocalReferences((current) => current.map((item) => item.id === reference.id ? { ...item, title: draftTitle.trim(), titleEnglish: draftTitleEnglish.trim() || null, scopeLabel: draftScopeLabel.trim() || null } : item));
      setEditingId(null); setSuccess("Referencia actualizada"); router.refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "No fue posible actualizar la referencia."); }
  };
  const toggle = async (reference: Reference) => {
    const active = reference.isActive ?? reference.status !== "RETIRED";
    const form = new FormData(); form.set("referenceId", String(reference.id)); form.set("isActive", String(!active));
    try {
      setError(""); await setProgramAcademicReferenceActive(form);
      setLocalReferences((current) => current.map((item) => item.id === reference.id ? { ...item, isActive: !active, status: !active ? "PUBLISHED" : "RETIRED" } : item));
      setSuccess("Aplicabilidad actualizada"); router.refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "No fue posible actualizar la aplicabilidad."); }
  };

  const actionButtons = (reference: Reference, active: boolean) => <div className="curricia-academic-reference-item-actions">
    <label className="curricia-reference-switch" onDoubleClick={(event) => event.stopPropagation()}>
      <input type="checkbox" checked={active} disabled={!editable} onChange={() => void toggle(reference)} aria-label={(active ? "Desactivar " : "Activar ") + reference.code} />
      <span aria-hidden="true" />
    </label>
  </div>;

  return <div className="curricia-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><div className="curricia-modal curricia-academic-reference-modal" role="dialog" aria-modal="true" aria-labelledby="academic-reference-config-title">
    <div className="curricia-modal-heading"><div><p className="eyebrow">SyllabIA · Configuración académica</p><h2 id="academic-reference-config-title">Configuración del programa</h2></div><button className="curricia-icon-button" type="button" aria-label="Cerrar configuración académica" onClick={onClose}><XMarkIcon aria-hidden="true" /></button></div>
    <p className="curricia-academic-reference-context">{programName}</p>
    <p className="curricia-modal-help">Configura los elementos del programa en el mismo orden del programa analítico. Los marcos externos se pueden activar para el programa, pero su fuente permanece bloqueada.</p>
    {error && <div className="curricia-form-error" role="alert" tabIndex={-1}>{error}</div>}{success && <div className="curricia-form-success" role="status">{success}</div>}
    <nav className="syllabia-academic-menu" aria-label="Secciones de configuración académica">{(Object.keys(sectionLabels) as Section[]).map((key) => <button key={key} aria-label={key === "RA" ? "Resultado de aprendizaje (RA)" : undefined} className={"button button-small " + (section === key ? "" : "button-secondary")} type="button" onClick={() => changeSection(key)}>{sectionLabels[key]}</button>)}</nav>
    {editable && section !== "FRAMEWORK_CRITERION" && section !== "SYLLABIA_ELEMENTS" && <form className="curricia-academic-reference-form" action={async (form) => { try { setError(""); setSuccess(""); form.set("programId", String(programId)); form.set("type", section); await createProgramAcademicReference(form); setSuccess("Referencia creada"); router.refresh(); (document.querySelector(".curricia-academic-reference-form") as HTMLFormElement | null)?.reset(); } catch (caught) { setError(caught instanceof Error ? caught.message : "No fue posible crear la referencia."); } }}>
      <input type="hidden" name="programId" value={programId} /><input type="hidden" name="type" value={section} />
      <label>Código<input name="code" required maxLength={80} placeholder="Ingrese el código" /></label>
      <label>Alcance<select name="scope" defaultValue="PROGRAM"><option value="INSTITUTION">Universidad</option><option value="FACULTY">Facultad</option><option value="PROGRAM">Programa</option></select></label>
      {section === "PEO" && <label>Descriptor del alcance<input name="scopeLabel" placeholder="Profesional integral" /></label>}
      {section === "PEO" ? <div className="curricia-academic-reference-bilingual-grid"><label>Descripción (Español)<textarea ref={firstField} name="title" required rows={5} maxLength={3000} placeholder="Escribe la descripción…" /></label><label>Description (English)<textarea name="titleEnglish" rows={5} maxLength={3000} placeholder="Write the English description…" /></label></div> : <label className="curricia-academic-reference-form-wide">Descripción<textarea ref={firstField} name="title" required rows={3} maxLength={3000} placeholder="Escribe la descripción…" /></label>}
      <div className="curricia-modal-actions curricia-academic-reference-form-wide"><button className="button button-secondary" type="button" onClick={onClose}>Cerrar</button><button className="button" type="submit">{addLabels[section]}</button></div>
    </form>}
    {section === "SYLLABIA_ELEMENTS" ? <ActivityTypeConfigGrid programId={programId} activityTypes={activityTypes} editable={editable} onSaved={onActivityTypeSaved} /> : <section className="curricia-academic-reference-list" aria-labelledby="academic-reference-list-title">
      <div className="curricia-academic-reference-list-heading"><h3 id="academic-reference-list-title">{sectionLabels[section]}</h3><span>{filteredItems.length} de {items.length}</span></div>
      <div className="curricia-academic-reference-toolbar">
        <label className="curricia-academic-reference-search">Buscar<input type="search" value={query} onChange={(event) => changeQuery(event.target.value)} placeholder="Código o descripción" /></label>
        <label className="curricia-academic-reference-page-size">Registros<select value={pageSize} onChange={(event) => changePageSize(Number(event.target.value))}><option value={5}>5</option><option value={10}>10</option><option value={25}>25</option><option value={50}>50</option></select></label>
      </div>
      {filteredItems.length ? <><div className="curricia-academic-reference-table-wrap"><table className={section === "PEO" ? "curricia-academic-reference-table is-peo-table" : "curricia-academic-reference-table"}><thead><tr>{sortableHeader("code", "Código")}{section === "PEO" ? <><th>Alcance</th><th>Descripción (Español)</th><th>Description (English)</th></> : <>{sortableHeader("title", "Descripción")}<th>Origen</th></>}{section !== "PEO" && sortableHeader("status", "Estado")}{section === "PEO" && <th>Estado</th>}<th>Acciones</th></tr></thead><tbody>{pageItems.map((reference) => { const active = reference.isActive ?? reference.status !== "RETIRED"; const canInlineEdit = editable && !reference.immutable; return <tr className={!active ? "is-inactive" : undefined} key={reference.id} tabIndex={canInlineEdit ? 0 : undefined} onDoubleClick={() => canInlineEdit && beginEdit(reference)} onKeyDown={(event) => { if (canInlineEdit && event.key === "Enter") beginEdit(reference); }}>{editingId === reference.id ? <td colSpan={columnCount}><div className="syllabia-reference-edit" onBlur={(event) => { const nextTarget = event.relatedTarget as Node | null; if (!nextTarget || !event.currentTarget.contains(nextTarget)) void saveEdit(reference); }}><strong>{reference.code}</strong>{reference.type === "PEO" && <input value={draftScopeLabel} onChange={(event) => setDraftScopeLabel(event.target.value)} placeholder="Descriptor del alcance" aria-label={"Descriptor de " + reference.code} />}<textarea value={draftTitle} onChange={(event) => setDraftTitle(event.target.value)} rows={3} aria-label={"Descripción de " + reference.code} />{reference.type === "PEO" && <textarea value={draftTitleEnglish} onChange={(event) => setDraftTitleEnglish(event.target.value)} rows={3} aria-label={"Descripción en inglés de " + reference.code} placeholder="English description" />}<div><span className="syllabia-helper">Se guarda automáticamente al salir.</span></div></div></td> : <><td><strong>{reference.code}</strong></td>{section === "PEO" ? <><td>{scopeLabels[reference.scope] ?? reference.scope}{reference.scopeLabel ? " · " + reference.scopeLabel : ""}</td><td>{reference.title}</td><td>{reference.titleEnglish || "—"}</td></> : <><td>{reference.title}</td><td>{(reference.origin === "ACADEMIC_FRAMEWORK" ? "Externa" : "Propia") + " · v" + reference.version}</td></>}<td>{reference.immutable ? "Fuente bloqueada" : active ? "Activa" : "Inactiva"}</td><td>{actionButtons(reference, active)}</td></>}</tr>; })}</tbody></table></div><div className="curricia-academic-reference-pagination"><span role="status">Mostrando {firstResult}–{lastResult} de {sortedItems.length}</span><div><button className="curricia-academic-reference-icon-action" type="button" disabled={currentPage <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} aria-label="Página anterior" data-tooltip="Página anterior" title="Página anterior"><ChevronLeftIcon aria-hidden="true" /></button><span>Página {currentPage} de {pageCount}</span><button className="curricia-academic-reference-icon-action" type="button" disabled={currentPage >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))} aria-label="Página siguiente" data-tooltip="Página siguiente" title="Página siguiente"><ChevronRightIcon aria-hidden="true" /></button></div></div></> : <p className="curricia-academic-reference-empty">No hay referencias que coincidan con la búsqueda.</p>}
    </section>}
  </div></div>;
}

