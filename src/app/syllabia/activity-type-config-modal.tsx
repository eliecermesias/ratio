"use client";

import { useEffect, useState } from "react";
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, ChevronUpIcon, ChevronUpDownIcon } from "@heroicons/react/24/outline";
import { TemporaryUpdateNotification, useTemporaryUpdateNotification } from "@/components/temporary-update-notification";

type ActivityType = {
  id: number;
  baseCode: string;
  code?: string | null;
  label: string;
  category?: string | null;
  description?: string | null;
  mainCompetence?: string | null;
  version: number;
  status: string;
  institutionId?: number | null;
};

type StrategyField = "category" | "label" | "description" | "mainCompetence";
type SortKey = StrategyField;
type Draft = Pick<ActivityType, StrategyField>;

const fieldLabels: Record<StrategyField, string> = { category: "Categoría", label: "Estrategia", description: "Mecánica y aplicación", mainCompetence: "Competencia principal" };
const categoryOrder = ["Expositivas y Dialógicas", "Aprendizaje Activo", "Investigación y Escritura", "Pensamiento Crítico", "Simulación y Práctica", "Metacognición y Evaluación"];

function visibleTypes(types: ActivityType[]) {
  const current = new Map<string, ActivityType>();
  for (const type of types) {
    const previous = current.get(type.baseCode);
    if (!previous || (type.institutionId && !previous.institutionId) || type.version > previous.version) current.set(type.baseCode, type);
  }
  const categoryPosition = (category: string | null | undefined) => { const index = categoryOrder.indexOf(category ?? ""); return index >= 0 ? index : categoryOrder.length; };
  return [...current.values()].sort((left, right) => (categoryPosition(left.category) - categoryPosition(right.category)) || left.label.localeCompare(right.label, "es", { numeric: true, sensitivity: "base" }));
}

function draftFrom(type: ActivityType): Draft { return { category: type.category ?? "", label: type.label, description: type.description ?? "", mainCompetence: type.mainCompetence ?? "" }; }
function valueOf(type: ActivityType, field: StrategyField) { return field === "label" ? type.label : type[field] ?? ""; }

export function ActivityTypeConfigGrid({ programId, activityTypes, editable, onSaved }: { programId: number; activityTypes: ActivityType[]; editable: boolean; onSaved: (type: ActivityType) => void }) {
  const [types, setTypes] = useState(activityTypes);
  const [editing, setEditing] = useState<{ code: string; field: StrategyField } | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("category");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const { notification, notify } = useTemporaryUpdateNotification();

  useEffect(() => setTypes(activityTypes), [activityTypes]);

  const allItems = visibleTypes(types);
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filteredItems = allItems.filter((type) => !normalizedQuery || [type.baseCode, type.category ?? "", type.label, type.description ?? "", type.mainCompetence ?? ""].some((value) => value.toLocaleLowerCase().includes(normalizedQuery)));
  const sortedItems = [...filteredItems].sort((left, right) => valueOf(left, sortKey).localeCompare(valueOf(right, sortKey), "es", { numeric: true, sensitivity: "base" }) * (sortDirection === "asc" ? 1 : -1));
  const pageCount = Math.max(1, Math.ceil(sortedItems.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageItems = sortedItems.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const firstResult = sortedItems.length ? (currentPage - 1) * pageSize + 1 : 0;
  const lastResult = Math.min(currentPage * pageSize, sortedItems.length);

  useEffect(() => setPage((current) => Math.min(current, pageCount)), [pageCount]);

  const beginEdit = (type: ActivityType, field: StrategyField) => {
    if (!editable) return;
    setEditing({ code: type.baseCode, field }); setDraft(draftFrom(type)); setError("");
  };
  const cancelEdit = () => { setEditing(null); setDraft(null); };

  const save = async (type: ActivityType) => {
    if (!draft) return;
    const cleanDraft = { category: draft.category?.trim() ?? "", label: draft.label.trim(), description: draft.description?.trim() ?? "", mainCompetence: draft.mainCompetence?.trim() ?? "" };
    if (!cleanDraft.label) { setError("La estrategia debe tener un nombre."); return; }
    const changed = (Object.keys(cleanDraft) as StrategyField[]).some((field) => cleanDraft[field] !== valueOf(type, field));
    if (!changed) { cancelEdit(); return; }
    try {
      setError("");
      const response = await fetch("/api/syllabia/activity-types", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ programId, baseCode: type.baseCode, ...cleanDraft }) });
      const result = await response.json() as ActivityType & { error?: string };
      if (!response.ok) throw new Error(result.error ?? "No fue posible guardar la estrategia.");
      setTypes((current) => [...current.filter((item) => item.baseCode !== result.baseCode), result]); onSaved(result); cancelEdit(); notify("Estrategia guardada");
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "No fue posible guardar la estrategia.";
      setError(message); notify(message, "error");
    }
  };

  const changeSort = (nextKey: SortKey) => { if (sortKey === nextKey) setSortDirection((current) => current === "asc" ? "desc" : "asc"); else { setSortKey(nextKey); setSortDirection("asc"); } setPage(1); };
  const sortIndicator = (key: SortKey) => sortKey !== key ? <ChevronUpDownIcon aria-hidden="true" /> : sortDirection === "asc" ? <ChevronUpIcon aria-hidden="true" /> : <ChevronDownIcon aria-hidden="true" />;
  const sortableHeader = (key: SortKey) => <th aria-sort={sortKey === key ? sortDirection === "asc" ? "ascending" : "descending" : "none"}><button className="curricia-academic-reference-sort syllabia-strategy-sort" type="button" onClick={() => changeSort(key)}>{fieldLabels[key]}{sortIndicator(key)}</button></th>;

  return <section className="syllabia-table-grid syllabia-element-config-grid syllabia-strategy-grid" aria-labelledby="syllabia-element-types-title">
    <TemporaryUpdateNotification notification={notification} />
    <div className="syllabia-table-grid-heading"><div><p className="eyebrow">Catálogo de SyllabIA</p><h3 id="syllabia-element-types-title">Estrategias de enseñanza y aprendizaje</h3><p className="syllabia-helper">Consulta el catálogo institucional y edita una estrategia con doble clic. Los cambios se guardan automáticamente al salir de la celda.</p></div><span className="syllabia-grid-count">{filteredItems.length} {filteredItems.length === 1 ? "estrategia" : "estrategias"}</span></div>
    {error && <div className="curricia-form-error" role="alert">{error}</div>}
    <div className="syllabia-element-config-toolbar"><label>Buscar<input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Buscar categoría, estrategia o competencia…" /></label><label>Registros<select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}><option value={5}>5</option><option value={8}>8</option><option value={15}>15</option><option value={30}>30</option></select></label></div>
    <div className="syllabia-table-scroll"><table><caption className="sr-only">Estrategias de enseñanza y aprendizaje</caption><colgroup><col className="syllabia-strategy-category-column" /><col className="syllabia-strategy-name-column" /><col className="syllabia-strategy-description-column" /><col className="syllabia-strategy-competence-column" /></colgroup><thead><tr>{sortableHeader("category")}{sortableHeader("label")}{sortableHeader("description")}{sortableHeader("mainCompetence")}</tr></thead><tbody>{pageItems.map((type) => <tr key={type.baseCode} className="syllabia-strategy-row">{(Object.keys(fieldLabels) as StrategyField[]).map((field) => <td key={field} onDoubleClick={() => beginEdit(type, field)}>{editing?.code === type.baseCode && editing.field === field ? field === "description" || field === "mainCompetence" ? <textarea autoFocus value={draft?.[field] ?? ""} rows={4} onChange={(event) => setDraft((current) => current ? { ...current, [field]: event.target.value } : current)} onBlur={() => void save(type)} onKeyDown={(event) => { if (event.key === "Escape") cancelEdit(); }} aria-label={`${fieldLabels[field]} de ${type.label}`} /> : <input autoFocus value={draft?.[field] ?? ""} onChange={(event) => setDraft((current) => current ? { ...current, [field]: event.target.value } : current)} onBlur={() => void save(type)} onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); if (event.key === "Escape") cancelEdit(); }} aria-label={`${fieldLabels[field]} de ${type.label}`} /> : <button className={`syllabia-grid-cell-value ${field === "description" || field === "mainCompetence" ? "syllabia-grid-cell-value-multiline" : ""}`} type="button" onDoubleClick={() => beginEdit(type, field)} onKeyDown={(event) => { if ((event.key === "Enter" || event.key === " ") && editable) { event.preventDefault(); beginEdit(type, field); } }} title={editable ? "Doble clic para editar" : undefined}>{valueOf(type, field) || "—"}</button>}</td>)}</tr>)}{pageItems.length === 0 && <tr><td className="syllabia-grid-empty" colSpan={4}>No hay estrategias que coincidan con la búsqueda.</td></tr>}</tbody></table></div>
    <div className="syllabia-grid-pagination"><span role="status">Mostrando {firstResult}–{lastResult} de {sortedItems.length}</span><div className="syllabia-grid-pagination-actions"><button className="syllabia-icon-action" type="button" disabled={currentPage <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} aria-label="Página anterior" data-tooltip="Página anterior" title="Página anterior"><ChevronLeftIcon aria-hidden="true" /></button><span aria-live="polite">Página {currentPage} de {pageCount}</span><button className="syllabia-icon-action" type="button" disabled={currentPage >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))} aria-label="Página siguiente" data-tooltip="Página siguiente" title="Página siguiente"><ChevronRightIcon aria-hidden="true" /></button></div></div>
  </section>;
}
