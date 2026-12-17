"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, PlusIcon, TrashIcon, XMarkIcon } from "@heroicons/react/24/outline";
import Swal from "sweetalert2";
import { TemporaryUpdateNotification, useTemporaryUpdateNotification } from "@/components/temporary-update-notification";
import { updateProgramAcademicReference } from "./curricular-reference-actions";

type Reference = { id: number; type: string; code: string; title: string; scopeLabel?: string | null; scope?: string; version?: number; status?: string; immutable?: boolean; isActive?: boolean };
type OutcomeRelation = { referenceId: number; level: "I" | "R" | "A" };
type CompetencyRaRelation = { competencyId: number; outcomeId: number };
type RelationLevel = OutcomeRelation["level"];
type RelationRow = { id: string; competencyId: number | null; outcomeIds: number[]; level: RelationLevel };

const scopeLabels: Record<string, string> = { INSTITUTION: "Universidad", FACULTY: "Facultad", PROGRAM: "Programa", COURSE: "Curso", DOCUMENT: "Documento" };
const levelDescriptions: Record<RelationLevel, string> = {
  I: "El curso introduce los conceptos requeridos para la formación de un RA.",
  R: "El curso refuerza los conceptos y contribuye a las capacidades para alcanzar el RA.",
  A: "El curso enfatiza en el logro del RA.",
};

function active(reference: Reference) {
  return reference.isActive ?? reference.status !== "RETIRED";
}

function compareReferenceCodes(left: Reference, right: Reference) {
  return left.code.localeCompare(right.code, "es", { numeric: true, sensitivity: "base" }) || left.id - right.id;
}

function pageButton(label: string, disabled: boolean, onClick: () => void, Icon: typeof ChevronLeftIcon) {
  return <button className="syllabia-table-icon-action" type="button" disabled={disabled} onClick={onClick} aria-label={label} data-tooltip={label} title={label}><Icon aria-hidden="true" /></button>;
}

type MultiSelectOption = { text: string; value: number; description: string };

function RatioMultiSelect({ data, value, disabled, onChange }: { data: MultiSelectOption[]; value: number[]; disabled: boolean; onChange: (value: number[]) => void }) {
  const selected = data.filter((option) => value.includes(option.value));
  return <details className="syllabia-multi-select">
    <summary aria-label="Resultados de aprendizaje seleccionados"><span className="syllabia-multi-select-chips">{selected.length ? selected.map((option) => <span className="syllabia-multi-select-chip" key={option.value}><span>{option.text}</span><button type="button" disabled={disabled} aria-label={`Quitar ${option.text}`} title={`Quitar ${option.text}`} onMouseDown={(event) => event.preventDefault()} onClick={(event) => { event.preventDefault(); event.stopPropagation(); onChange(value.filter((item) => item !== option.value)); }}><XMarkIcon aria-hidden="true" /></button></span>) : <span className="syllabia-grid-placeholder">Selecciona RA</span>}</span><ChevronDownIcon aria-hidden="true" /></summary>
    <div className="syllabia-multi-select-options" role="group" aria-label="Resultados de aprendizaje">
      {data.map((option) => <label key={option.value}><input type="checkbox" checked={value.includes(option.value)} disabled={disabled} onChange={(event) => onChange(event.target.checked ? [...value, option.value] : value.filter((item) => item !== option.value))} /><span><strong>{option.text}</strong><small>{option.description}</small></span></label>)}
    </div>
  </details>;
}

export function ProgramObjectiveGrid({ references, readOnly }: { references: Reference[]; readOnly: boolean }) {
  const [items, setItems] = useState(() => references.filter((reference) => reference.type === "PEO" && active(reference)));
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draftScope, setDraftScope] = useState("");
  const [draftTitle, setDraftTitle] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const { notification, notify } = useTemporaryUpdateNotification();

  useEffect(() => {
    setItems(references.filter((reference) => reference.type === "PEO" && active(reference)));
  }, [references]);

  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageItems = items.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const beginEdit = (reference: Reference) => {
    if (readOnly || reference.immutable) return;
    setEditingId(reference.id);
    setDraftScope(reference.scopeLabel ?? scopeLabels[reference.scope ?? ""] ?? "");
    setDraftTitle(reference.title);
  };
  const save = async (reference: Reference) => {
    if (!draftTitle.trim()) return;
    const form = new FormData();
    form.set("referenceId", String(reference.id));
    form.set("title", draftTitle);
    form.set("scopeLabel", draftScope);
    try {
      await updateProgramAcademicReference(form);
      setItems((current) => current.map((item) => item.id === reference.id ? { ...item, title: draftTitle.trim(), scopeLabel: draftScope.trim() || null } : item));
      setEditingId(null);
      notify("PEO guardado");
    } catch (error) {
      notify(error instanceof Error ? error.message : "No fue posible guardar el PEO.", "error");
    }
  };

  return <section className="syllabia-table-grid syllabia-peo-grid" aria-labelledby="program-objectives-title">
    <TemporaryUpdateNotification notification={notification} />
    <div className="syllabia-table-grid-heading"><div><p className="eyebrow">Objetivos educacionales</p><h3 id="program-objectives-title">PEO aplicables al programa</h3><p className="syllabia-helper">Doble clic en una fila para editar el alcance o el texto. Los cambios se guardan automáticamente.</p></div><span className="syllabia-table-count">{items.length} PEO</span></div>
    <div className="syllabia-table-scroll"><table><caption className="sr-only">Objetivos educacionales del programa</caption><thead><tr><th>PEO Id</th><th>PEO Alcance</th><th>PEO</th></tr></thead><tbody>{pageItems.map((reference) => {
      const canEdit = !readOnly && !reference.immutable;
      return <tr key={reference.id} tabIndex={canEdit ? 0 : undefined} onDoubleClick={() => beginEdit(reference)} onKeyDown={(event) => { if (canEdit && event.key === "Enter") beginEdit(reference); }}>
        {editingId === reference.id ? <td colSpan={3}><div className="syllabia-peo-inline-edit" onBlur={(event) => { const nextTarget = event.relatedTarget as Node | null; if (!nextTarget || !event.currentTarget.contains(nextTarget)) void save(reference); }}><strong>{reference.code}</strong><input value={draftScope} onChange={(event) => setDraftScope(event.target.value)} aria-label={`PEO Alcance de ${reference.code}`} placeholder="PEO Alcance" /><textarea value={draftTitle} onChange={(event) => setDraftTitle(event.target.value)} aria-label={`PEO de ${reference.code}`} rows={4} /></div></td> : <><td><strong>{reference.code}</strong></td><td>{reference.scopeLabel || scopeLabels[reference.scope ?? ""] || "—"}</td><td>{reference.title}</td></>}
      </tr>;
    })}{items.length === 0 && <tr><td colSpan={3} className="syllabia-grid-empty">No hay PEO aplicables a este programa.</td></tr>}</tbody></table></div>
    {items.length > 0 && <div className="syllabia-table-pagination"><span role="status">Mostrando {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, items.length)} de {items.length}</span><label>Registros<select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}><option value={3}>3</option><option value={5}>5</option><option value={10}>10</option></select></label><div>{pageButton("Página anterior", currentPage <= 1, () => setPage((value) => Math.max(1, value - 1)), ChevronLeftIcon)}<span>Página {currentPage} de {pageCount}</span>{pageButton("Página siguiente", currentPage >= pageCount, () => setPage((value) => Math.min(pageCount, value + 1)), ChevronRightIcon)}</div></div>}
  </section>;
}

function buildRows(competencyRelations: CompetencyRaRelation[], outcomeRelations: OutcomeRelation[]): RelationRow[] {
  const levels = new Map(outcomeRelations.map((relation) => [relation.referenceId, relation.level]));
  const grouped = new Map<number, number[]>();
  for (const relation of competencyRelations) grouped.set(relation.competencyId, [...(grouped.get(relation.competencyId) ?? []), relation.outcomeId]);
  return [...grouped.entries()].map(([competencyId, outcomeIds], index) => ({ id: `relation-${competencyId}-${index}`, competencyId, outcomeIds: [...new Set(outcomeIds)], level: levels.get(outcomeIds[0]) ?? "I" }));
}

function serializeRows(rows: RelationRow[]) {
  const competencyRelations: CompetencyRaRelation[] = [];
  const outcomeRelations: OutcomeRelation[] = [];
  for (const row of rows) {
    if (!row.competencyId) continue;
    for (const outcomeId of row.outcomeIds) {
      competencyRelations.push({ competencyId: row.competencyId, outcomeId });
      outcomeRelations.push({ referenceId: outcomeId, level: row.level });
    }
  }
  return { competencyRelations, outcomeRelations };
}

export function PendingRelationsGrid({ references, competencyRelations, outcomeRelations, readOnly, onChange, onSave, onCancel }: { references: Reference[]; competencyRelations: CompetencyRaRelation[]; outcomeRelations: OutcomeRelation[]; readOnly: boolean; onChange: (competencyRelations: CompetencyRaRelation[], outcomeRelations: OutcomeRelation[]) => void; onSave: (competencyRelations: CompetencyRaRelation[], outcomeRelations: OutcomeRelation[]) => Promise<boolean>; onCancel?: () => void }) {
  const competencies = references.filter((reference) => reference.type === "COMPETENCY" && active(reference)).sort(compareReferenceCodes);
  const outcomes = references.filter((reference) => reference.type === "RA" && active(reference)).sort(compareReferenceCodes);
  const [rows, setRows] = useState<RelationRow[]>(() => buildRows(competencyRelations, outcomeRelations));
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<"competency" | "level">("competency");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [saving, setSaving] = useState(false);
  const rowsRef = useRef(rows);
  useEffect(() => { rowsRef.current = rows; }, [rows]);
  const text = (id: number) => references.find((reference) => reference.id === id)?.code ?? "";
  const filtered = rows.filter((row) => !query.trim() || [text(row.competencyId ?? 0), ...row.outcomeIds.map(text)].some((value) => value.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())));
  const sorted = [...filtered].sort((left, right) => { const a = sortKey === "competency" ? text(left.competencyId ?? 0) : left.level; const b = sortKey === "competency" ? text(right.competencyId ?? 0) : right.level; return a.localeCompare(b, "es", { numeric: true }) * (sortDirection === "asc" ? 1 : -1); });
  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageItems = sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const updateRow = (id: string, patch: Partial<RelationRow>) => { const next = rowsRef.current.map((row) => row.id === id ? { ...row, ...patch } : row); setRows(next); rowsRef.current = next; };
  const addRow = () => { const next = [...rowsRef.current, { id: `relation-${Date.now()}`, competencyId: null, outcomeIds: [], level: "I" as const }]; setRows(next); rowsRef.current = next; };
  const removeRow = (id: string) => { const next = rowsRef.current.filter((row) => row.id !== id); setRows(next); rowsRef.current = next; };
  const savePackage = async () => {
    if (readOnly || saving) return;
    const serialized = serializeRows(rowsRef.current);
    setSaving(true);
    try {
      const saved = await onSave(serialized.competencyRelations, serialized.outcomeRelations);
      if (!saved) {
        await Swal.fire({ icon: "error", title: "No se pudo guardar el paquete", text: "No se aplicaron los cambios en Competencias y Resultados de Aprendizaje." });
        return;
      }
      onChange(serialized.competencyRelations, serialized.outcomeRelations);
      await Swal.fire({ icon: "success", title: "Paquete guardado", text: `${serialized.competencyRelations.length} relación(es) entre competencias y resultados de aprendizaje fueron guardadas.` });
    } catch (error) {
      await Swal.fire({ icon: "error", title: "No se pudo guardar el paquete", text: error instanceof Error ? error.message : "No se aplicaron los cambios." });
    } finally {
      setSaving(false);
    }
  };
  const sortHeader = (key: "competency" | "level", label: string) => <th aria-sort={sortKey === key ? sortDirection === "asc" ? "ascending" : "descending" : "none"}><button className="syllabia-table-sort" type="button" onClick={() => { if (sortKey === key) setSortDirection((value) => value === "asc" ? "desc" : "asc"); else { setSortKey(key); setSortDirection("asc"); } }}>{label}<span aria-hidden="true">{sortKey === key ? sortDirection === "asc" ? "↑" : "↓" : "↕"}</span></button></th>;

  return <section className="syllabia-table-grid syllabia-relations-grid" aria-labelledby="pending-relations-grid-title">
    <div className="syllabia-table-grid-heading"><div><p className="eyebrow">Relación curricular</p><h3 id="pending-relations-grid-title">Competencias y resultados de aprendizaje</h3><p className="syllabia-helper">Agrega una competencia, selecciona uno o varios RA y define el nivel de relación del curso. Usa Aceptar para guardar el paquete.</p></div><div className="syllabia-table-grid-heading-actions"><button className="syllabia-table-icon-action" type="button" disabled={readOnly || saving || !competencies.length || !outcomes.length} onClick={addRow} aria-label="Agregar relación" data-tooltip="Agregar relación" title="Agregar relación"><PlusIcon aria-hidden="true" /></button></div></div>
    <div className="syllabia-table-toolbar"><label>Buscar<input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Código C o RA" /></label><label>Registros<select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}><option value={3}>3</option><option value={5}>5</option><option value={10}>10</option></select></label></div>
    <div className="syllabia-table-scroll"><table><caption className="sr-only">Relaciones entre competencias y resultados de aprendizaje</caption><thead><tr>{sortHeader("competency", "Competencia (C)")}<th>Resultados de aprendizaje (RA)</th>{sortHeader("level", "Nivel de relación del curso con los RA")}<th><span className="sr-only">Acciones</span></th></tr></thead><tbody>{pageItems.map((row) => <tr key={row.id}><td><select value={row.competencyId ?? ""} disabled={readOnly || saving} onChange={(event) => updateRow(row.id, { competencyId: event.target.value ? Number(event.target.value) : null })} aria-label="Competencia"><option value="">Selecciona C</option>{competencies.map((reference) => <option key={reference.id} value={reference.id} title={reference.title}>{reference.code}</option>)}</select></td><td><RatioMultiSelect data={outcomes.map((reference) => ({ text: reference.code, value: reference.id, description: reference.title }))} value={row.outcomeIds} disabled={readOnly || saving} onChange={(value) => updateRow(row.id, { outcomeIds: value })} /></td><td><select value={row.level} disabled={readOnly || saving} onChange={(event) => updateRow(row.id, { level: event.target.value as RelationLevel })} aria-label="Nivel de relación" title={levelDescriptions[row.level]}><option value="I" title={levelDescriptions.I}>I · Introduce</option><option value="R" title={levelDescriptions.R}>R · Refuerza</option><option value="A" title={levelDescriptions.A}>A · Afianza</option></select></td><td><button className="syllabia-table-icon-action is-danger" type="button" disabled={readOnly || saving} onClick={() => removeRow(row.id)} aria-label="Eliminar relación" data-tooltip="Eliminar relación" title="Eliminar relación"><TrashIcon aria-hidden="true" /></button></td></tr>)}{pageItems.length === 0 && <tr><td colSpan={4} className="syllabia-grid-empty">Aún no hay relaciones. Usa el botón + para agregar la primera.</td></tr>}</tbody></table></div>
    <div className="syllabia-table-pagination"><span role="status">{sorted.length ? `Mostrando ${(currentPage - 1) * pageSize + 1}–${Math.min(currentPage * pageSize, sorted.length)} de ${sorted.length}` : "0 relaciones"}</span><div>{pageButton("Página anterior", currentPage <= 1, () => setPage((value) => Math.max(1, value - 1)), ChevronLeftIcon)}<span>Página {currentPage} de {pageCount}</span>{pageButton("Página siguiente", currentPage >= pageCount, () => setPage((value) => Math.min(pageCount, value + 1)), ChevronRightIcon)}</div></div><div className="syllabia-relations-actions"><button className="button button-secondary" type="button" disabled={saving} onClick={onCancel}>Cancelar</button><button className="button" type="button" disabled={readOnly || saving} onClick={() => void savePackage()}>Aceptar</button></div>
  </section>;
}
