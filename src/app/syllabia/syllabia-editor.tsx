"use client";

import { useRef, useState } from "react";
import { TrashIcon } from "@heroicons/react/24/outline";

export type SyllabiaElementAction = "description" | "objectives" | "topics" | "methodologies" | "activities" | "evaluation" | "entryProfile" | "exitProfile" | "masteryCriteria" | "resources" | "bibliography" | "policies";
type Row = { id: string; name: string; description: string; activity: string; evaluation: string };
type Content = { description: string; objectives: string; topics: Row[]; methodologies: Row[]; activities: Row[]; evaluation: Row[]; resources: Row[]; bibliography: Row[]; policies: string };
type Definition = { id: number; status: string; version: number; content: unknown; entryProfile: unknown; exitProfile: unknown; masteryCriteria: unknown } | null;
export type SyllabiaSavedDefinition = { id: number; status: string; version: number; content: unknown; entryProfile: unknown; exitProfile: unknown; masteryCriteria: unknown };
type Props = { programId: number; courseId: number; definition: Definition; modalAction: SyllabiaElementAction; editable?: boolean; onSaved?: (definition: SyllabiaSavedDefinition) => void };

const newRow = (): Row => ({ id: `${Date.now()}-${Math.random()}`, name: "", description: "", activity: "", evaluation: "" });
const rows = (value: unknown): Row[] => Array.isArray(value) ? value.map((item) => { const record = item && typeof item === "object" ? item as Record<string, unknown> : {}; return { id: typeof record.id === "string" ? record.id : `${Date.now()}-${Math.random()}`, name: typeof record.name === "string" ? record.name : typeof record.title === "string" ? record.title : "", description: typeof record.description === "string" ? record.description : "", activity: typeof record.activity === "string" ? record.activity : "", evaluation: typeof record.evaluation === "string" ? record.evaluation : typeof record.instrument === "string" ? record.instrument : "" }; }) : [];
const normalizeContent = (value: unknown): Content => { const record = value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {}; return { description: typeof record.description === "string" ? record.description : "", objectives: typeof record.objectives === "string" ? record.objectives : "", topics: rows(record.topics ?? record.units), methodologies: rows(record.methodologies), activities: rows(record.activities), evaluation: rows(record.evaluation), resources: rows(record.resources), bibliography: rows(record.bibliography), policies: typeof record.policies === "string" ? record.policies : "" }; };
const richText = (value: unknown) => typeof value === "string" ? value : "";

function RichTextField({ label, value, onChange, readOnly }: { label: string; value: string; onChange: (value: string) => void; readOnly: boolean }) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [characterCount, setCharacterCount] = useState(() => value.replace(/<[^>]+>/g, "").length);
  const execute = (command: string, commandValue?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, commandValue);
    if (editorRef.current) onChange(editorRef.current.innerHTML);
  };
  const handleInput = (event: React.FormEvent<HTMLDivElement>) => {
    const html = event.currentTarget.innerHTML;
    setCharacterCount(event.currentTarget.textContent?.length ?? 0);
    onChange(html);
  };
  const toolButton = (text: string, labelText: string, command: string, commandValue?: string) => <button className="syllabia-editor-tool" type="button" disabled={readOnly} aria-label={labelText} data-tooltip={labelText} title={labelText} onMouseDown={(event) => event.preventDefault()} onClick={() => execute(command, commandValue)}>{text}</button>;
  return <div className="syllabia-rich-text-field"><span className="syllabia-rich-text-label">{label}</span><div className="syllabia-rich-text-shell"><div className="syllabia-rich-text-toolbar" aria-label={`Formato de ${label}`}><div className="syllabia-editor-tool-group"><label className="sr-only" htmlFor={`format-${label}`}>Estilo de texto</label><select id={`format-${label}`} disabled={readOnly} defaultValue="p" onChange={(event) => execute("formatBlock", event.target.value)}><option value="p">Párrafo</option><option value="h3">Título</option><option value="h4">Subtítulo</option></select></div><div className="syllabia-editor-tool-group" aria-label="Formato de texto">{toolButton("B", "Negrita", "bold")}{toolButton("I", "Cursiva", "italic")}{toolButton("U", "Subrayado", "underline")}</div><div className="syllabia-editor-tool-group" aria-label="Listas">{toolButton("• Lista", "Lista con viñetas", "insertUnorderedList")}{toolButton("1. Lista", "Lista numerada", "insertOrderedList")}</div><div className="syllabia-editor-tool-group" aria-label="Alineación">{toolButton("Izq.", "Alinear a la izquierda", "justifyLeft")}{toolButton("Centro", "Centrar", "justifyCenter")}{toolButton("Der.", "Alinear a la derecha", "justifyRight")}</div><div className="syllabia-editor-tool-group syllabia-editor-tool-group-last">{toolButton("↶", "Deshacer", "undo")}{toolButton("↷", "Rehacer", "redo")}{toolButton("Limpiar", "Limpiar formato", "removeFormat")}</div></div><div ref={editorRef} className="syllabia-rich-text" contentEditable={!readOnly} suppressContentEditableWarning dangerouslySetInnerHTML={{ __html: value }} onInput={handleInput} role="textbox" aria-multiline="true" data-placeholder={`Escribe el ${label.toLowerCase()} del curso…`} /></div><div className="syllabia-rich-text-footer"><span>Texto enriquecido</span><span>{characterCount} caracteres</span></div></div>;
}

function TableGrid({ label, rows: values, onChange, onAutosave, readOnly, associateEvaluation = false }: { label: string; rows: Row[]; onChange: (rows: Row[]) => void; onAutosave: (rows: Row[]) => void; readOnly: boolean; associateEvaluation?: boolean }) {
  const [editing, setEditing] = useState<{ index: number; field: keyof Row } | null>(null);
  const update = (index: number, field: keyof Row, value: string) => values.map((row, rowIndex) => rowIndex === index ? { ...row, [field]: value } : row);
  const commit = (nextRows: Row[]) => { onChange(nextRows); setEditing(null); void onAutosave(nextRows); };
  const cell = (row: Row, index: number, field: keyof Row, placeholder: string, labelText: string, required = false) => editing?.index === index && editing.field === field ? <input autoFocus required={required} value={row[field]} onChange={(event) => onChange(update(index, field, event.target.value))} onBlur={(event) => commit(update(index, field, event.currentTarget.value))} onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); if (event.key === "Escape") setEditing(null); }} placeholder={placeholder} readOnly={readOnly} aria-label={labelText} /> : <button className="syllabia-grid-cell-value" type="button" onDoubleClick={() => !readOnly && setEditing({ index, field })} onKeyDown={(event) => { if ((event.key === "Enter" || event.key === " ") && !readOnly) { event.preventDefault(); setEditing({ index, field }); } }} title={readOnly ? undefined : "Doble clic para editar"} aria-label={`${labelText}. Doble clic para editar`}>{row[field] || <span className="syllabia-grid-placeholder">{placeholder}</span>}</button>;
  return <section className={`syllabia-table-grid ${associateEvaluation ? "syllabia-content-grid" : ""}`} aria-labelledby={`grid-${label}`}><div className="syllabia-table-grid-heading"><div><p className="eyebrow">Syllabus</p><h3 id={`grid-${label}`}>{label}</h3>{associateEvaluation && <p className="syllabia-helper">Cada contenido se relaciona con una actividad y una evaluación o evidencia.</p>}</div><button className="button button-secondary button-small" type="button" disabled={readOnly} onClick={() => { const next = [...values, newRow()]; onChange(next); setEditing({ index: next.length - 1, field: "name" }); }}>Agregar registro</button></div><div className="syllabia-table-scroll"><table><caption className="sr-only">Registros de {label}</caption><thead><tr><th>{associateEvaluation ? "Tema" : "Nombre"}</th><th>{associateEvaluation ? "Subtemas" : "Descripción"}</th>{associateEvaluation && <><th>Actividad asociada</th><th>Instrumento / evidencia</th></>}<th><span className="sr-only">Acciones</span></th></tr></thead><tbody>{values.map((row, index) => <tr key={row.id}><td>{cell(row, index, "name", associateEvaluation ? "Tema" : "Nombre", `${label}, ${associateEvaluation ? "tema" : "nombre"} ${index + 1}`, associateEvaluation)}</td><td>{cell(row, index, "description", associateEvaluation ? "Subtemas" : "Descripción", `${label}, ${associateEvaluation ? "subtemas" : "descripción"} ${index + 1}`)}</td>{associateEvaluation && <><td>{cell(row, index, "activity", "Actividad", `Actividad asociada al contenido ${index + 1}`, true)}</td><td>{cell(row, index, "evaluation", "Instrumento o evidencia", `Evaluación del contenido ${index + 1}`, true)}</td></>}<td><button className="syllabia-row-remove syllabia-icon-action" type="button" disabled={readOnly} onClick={() => { const next = values.filter((_, rowIndex) => rowIndex !== index); onChange(next); void onAutosave(next); }} aria-label={`Eliminar registro de ${label}`} data-tooltip="Eliminar registro" title="Eliminar registro"><TrashIcon aria-hidden="true" /></button></td></tr>)}{values.length === 0 && <tr><td colSpan={associateEvaluation ? 5 : 3} className="syllabia-grid-empty">Aún no hay registros. Agrega el primero.</td></tr>}</tbody></table></div></section>;
}

export function SyllabiaEditor({ programId, courseId, definition, modalAction, editable = true, onSaved }: Props) {
  const [content, setContent] = useState<Content>(normalizeContent(definition?.content));
  const [entryProfile, setEntryProfile] = useState(richText(definition?.entryProfile));
  const [exitProfile, setExitProfile] = useState(richText(definition?.exitProfile));
  const [masteryCriteria, setMasteryCriteria] = useState(JSON.stringify(definition?.masteryCriteria ?? {}, null, 2));
  const [definitionId, setDefinitionId] = useState<number | null>(definition?.id ?? null);
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const saveInFlight = useRef(false);
  const readOnly = !editable || definition?.status === "PUBLISHED";
  const tableAction = ["topics", "methodologies", "activities", "evaluation", "resources", "bibliography"].includes(modalAction) ? modalAction as "topics" | "methodologies" | "activities" | "evaluation" | "resources" | "bibliography" : null;
  const textAction = ["description", "objectives", "policies"].includes(modalAction) ? modalAction as "description" | "objectives" | "policies" : null;
  const textLabel = textAction === "description" ? "Descripción y justificación" : textAction === "objectives" ? "Objetivos del curso" : "Políticas del curso";
  async function persist(nextContent = content, nextEntryProfile = entryProfile, nextExitProfile = exitProfile, nextMasteryCriteria = masteryCriteria, closeAfter = false): Promise<SyllabiaSavedDefinition | null> {
    if (saving || saveInFlight.current || readOnly) return null;
    saveInFlight.current = true;
    setSaving(true);
    setStatus(closeAfter ? "Guardando…" : "Guardando automáticamente…");
    try {
      const payload = { content: nextContent, entryProfile: nextEntryProfile, exitProfile: nextExitProfile, masteryCriteria: JSON.parse(nextMasteryCriteria) };
      const response = definitionId ? await fetch(`/api/syllabia/definitions/${definitionId}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }) : await fetch("/api/syllabia/definitions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ programId, courseId, ...payload }) });
      const responseText = await response.text();
      const contentType = response.headers.get("content-type") ?? "";
      let result: { id?: number; status?: string; version?: number; definition?: { id: number; status: string; version: number }; error?: string } = {};
      if (contentType.includes("application/json")) {
        try {
          result = JSON.parse(responseText) as typeof result;
        } catch {
          throw new Error(`El servidor devolvió JSON inválido (${response.status}).`);
        }
      } else {
        throw new Error(`El servidor devolvió una respuesta no válida (${response.status}). Verifica que la API de SyllabIA esté disponible en localhost:3000.`);
      }
      if (!response.ok) throw new Error(result.error ?? "No fue posible guardar.");
      const savedId = result.id ?? result.definition?.id ?? definitionId;
      if (!savedId) throw new Error("El servidor no devolvió el identificador del syllabus.");
      setDefinitionId(savedId);
      setStatus(closeAfter ? "Aceptado" : "Guardado automáticamente");
      return { id: savedId, status: result.status ?? result.definition?.status ?? definition?.status ?? "DRAFT", version: result.version ?? result.definition?.version ?? definition?.version ?? 1, content: nextContent, entryProfile: nextEntryProfile, exitProfile: nextExitProfile, masteryCriteria: payload.masteryCriteria };
    } catch (error) { setStatus(error instanceof Error ? error.message : "Revisa el elemento."); } finally { saveInFlight.current = false; setSaving(false); }
    return null;
  }
  async function save(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); const saved = await persist(content, entryProfile, exitProfile, masteryCriteria, true); if (saved) onSaved?.(saved); }
  return <form className="syllabia-editor syllabia-element-form" onSubmit={save} aria-describedby="syllabia-editor-status"><p className="syllabia-helper">Edita los valores con doble clic. Los cambios se guardan automáticamente al salir de cada campo.</p>{tableAction && <TableGrid label={tableAction === "topics" ? "Temas y subtemas" : tableAction === "methodologies" ? "Metodologías" : tableAction === "activities" ? "Actividades de enseñanza" : tableAction === "evaluation" ? "Evaluación" : tableAction === "resources" ? "Recursos y software" : "Bibliografía"} rows={content[tableAction]} onChange={(value) => setContent({ ...content, [tableAction]: value })} onAutosave={(value) => void persist({ ...content, [tableAction]: value })} readOnly={readOnly} associateEvaluation={tableAction === "topics"} />}{textAction && <RichTextField label={textLabel} value={content[textAction]} onChange={(value) => setContent({ ...content, [textAction]: value })} readOnly={readOnly} />}{modalAction === "entryProfile" && <RichTextField label="Perfil de ingreso" value={entryProfile} onChange={setEntryProfile} readOnly={readOnly} />}{modalAction === "exitProfile" && <RichTextField label="Perfil de salida" value={exitProfile} onChange={setExitProfile} readOnly={readOnly} />}{modalAction === "masteryCriteria" && <label>Criterios de dominio para EvalIA<textarea value={masteryCriteria} onChange={(event) => setMasteryCriteria(event.target.value)} rows={8} readOnly={readOnly} /><span className="syllabia-helper">Describe qué debe demostrar el estudiante para evidenciar que alcanzó el resultado de aprendizaje.</span></label>}<div className="syllabia-editor-actions"><span id="syllabia-editor-status" role="status" aria-live="polite">{status}</span><button className="button" type="submit" disabled={readOnly || saving}>Aceptar</button></div></form>;
}
