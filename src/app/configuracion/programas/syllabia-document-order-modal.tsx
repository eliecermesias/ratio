"use client";

import { useEffect, useRef, useState } from "react";
import { Bars3Icon, CheckIcon, ChevronDownIcon, ChevronUpIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { notifyTableError, notifyTableSaved } from "@/components/sweet-alert-feedback";
import { normalizeSyllabiaElementCodes, normalizeSyllabiaElementOrder, syllabiaElementOptions, type SyllabiaElementCode } from "@/lib/syllabia/elements";
import { saveProgramSyllabiaElementOrder } from "./actions";

type Program = { id: number; name: string; syllabiaElements: unknown; syllabiaElementOrder: unknown };

export function SyllabiaDocumentOrderModal({ program, onClose, onSaved }: { program: Program; onClose: () => void; onSaved: (order: SyllabiaElementCode[]) => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const enabled = new Set(normalizeSyllabiaElementCodes(program.syllabiaElements));
  const initialOrder = normalizeSyllabiaElementOrder(program.syllabiaElementOrder).filter((code) => enabled.has(code));
  const [order, setOrder] = useState<SyllabiaElementCode[]>(initialOrder);
  const [saving, setSaving] = useState(false);
  const [draggedCode, setDraggedCode] = useState<SyllabiaElementCode | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const move = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= order.length) return;
    setOrder((current) => {
      const next = [...current];
      [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
      return next;
    });
  };

  const moveTo = (sourceCode: SyllabiaElementCode, targetCode: SyllabiaElementCode) => {
    if (sourceCode === targetCode) return;
    setOrder((current) => {
      const next = [...current];
      const sourceIndex = next.indexOf(sourceCode);
      const targetIndex = next.indexOf(targetCode);
      if (sourceIndex < 0 || targetIndex < 0) return current;
      next.splice(sourceIndex, 1);
      next.splice(next.indexOf(targetCode), 0, sourceCode);
      return next;
    });
  };

  const save = async () => {
    setSaving(true);
    const form = new FormData();
    form.set("programId", String(program.id));
    form.set("syllabiaElementOrder", JSON.stringify(order));
    try {
      await saveProgramSyllabiaElementOrder(form);
      onSaved(order);
      await notifyTableSaved("Orden del documento actualizado");
      onClose();
    } catch (error) {
      await notifyTableError(error instanceof Error ? error.message : "No se pudo guardar el orden del documento.");
    } finally {
      setSaving(false);
    }
  };

  return <dialog ref={dialogRef} className="security-management-dialog syllabia-program-elements-dialog" aria-labelledby="syllabia-document-order-title" onCancel={(event) => { event.preventDefault(); onClose(); }}>
    <div className="security-dialog-heading"><div><p className="eyebrow">Configuración por programa</p><h2 id="syllabia-document-order-title">Orden del documento</h2><p>{program.name}</p></div><button className="security-icon-button" type="button" onClick={onClose} aria-label="Cerrar orden del documento"><XMarkIcon aria-hidden="true" /></button></div>
    <div className="syllabia-program-elements-body"><p className="syllabia-program-elements-help">Arrastra cada elemento desde el icono de seis puntos para organizar la secuencia. También puedes usar los botones de subir y bajar.</p><div className="syllabia-document-order-table-wrap"><table className="settings-editable-table"><caption className="sr-only">Orden de elementos del documento</caption><thead><tr><th>Posición</th><th>Elemento</th><th><span className="sr-only">Acciones</span></th></tr></thead><tbody>{order.map((code, index) => { const option = syllabiaElementOptions.find((item) => item.code === code); return <tr key={code} className={draggedCode === code ? "is-dragging" : undefined} onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "move"; }} onDrop={(event) => { event.preventDefault(); const sourceCode = event.dataTransfer.getData("text/plain") as SyllabiaElementCode || draggedCode; if (sourceCode) moveTo(sourceCode, code); setDraggedCode(null); }}><td>{index + 1}</td><td><div className="syllabia-document-order-item"><button className="syllabia-document-order-drag-handle" type="button" draggable={!saving} onDragStart={(event) => { event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", code); setDraggedCode(code); }} onDragEnd={() => setDraggedCode(null)} aria-label={`Arrastrar ${option?.label ?? code}`} data-tooltip="Arrastrar para ordenar" title="Arrastrar para ordenar"><Bars3Icon aria-hidden="true" /></button><span><strong>{option?.label ?? code}</strong><small>{option?.description}</small></span></div></td><td><div className="syllabia-document-order-actions"><button className="security-icon-button" type="button" disabled={saving || index === 0} onClick={() => move(index, -1)} aria-label={`Subir ${option?.label ?? code}`} data-tooltip="Subir" title="Subir"><ChevronUpIcon aria-hidden="true" /></button><button className="security-icon-button" type="button" disabled={saving || index === order.length - 1} onClick={() => move(index, 1)} aria-label={`Bajar ${option?.label ?? code}`} data-tooltip="Bajar" title="Bajar"><ChevronDownIcon aria-hidden="true" /></button></div></td></tr>; })}</tbody></table></div></div>
    <div className="security-dialog-actions"><button className="button button-secondary" type="button" onClick={onClose} disabled={saving}>Cancelar</button><button className="button" type="button" onClick={() => void save()} disabled={saving}><CheckIcon aria-hidden="true" />{saving ? "Guardando…" : "Aceptar"}</button></div>
  </dialog>;
}
