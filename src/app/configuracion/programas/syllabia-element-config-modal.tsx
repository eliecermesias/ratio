"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { notifyTableError, notifyTableSaved } from "@/components/sweet-alert-feedback";
import { normalizeSyllabiaElementCodes, syllabiaElementOptions, type SyllabiaElementCode } from "@/lib/syllabia/elements";
import { saveProgramSyllabiaElements } from "./actions";

type Program = { id: number; name: string; syllabiaElements: unknown };

export function SyllabiaElementConfigModal({ program, onClose, onSaved }: { program: Program; onClose: () => void; onSaved: (elements: SyllabiaElementCode[]) => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<SyllabiaElementCode[]>(() => normalizeSyllabiaElementCodes(program.syllabiaElements));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const toggle = (code: SyllabiaElementCode) => setSelected((current) => current.includes(code) ? current.filter((item) => item !== code) : [...current, code]);
  const save = async () => {
    setSaving(true);
    const form = new FormData();
    form.set("programId", String(program.id));
    form.set("syllabiaElements", JSON.stringify(selected));
    try {
      await saveProgramSyllabiaElements(form);
      onSaved(selected);
      await notifyTableSaved("Elementos de SyllabIA actualizados");
      onClose();
    } catch (error) {
      await notifyTableError(error instanceof Error ? error.message : "No se pudo guardar la configuración de SyllabIA.");
    } finally {
      setSaving(false);
    }
  };

  return <dialog ref={dialogRef} className="security-management-dialog syllabia-program-elements-dialog" aria-labelledby="syllabia-program-elements-title" onCancel={(event) => { event.preventDefault(); onClose(); }}>
    <div className="security-dialog-heading"><div><p className="eyebrow">Configuración por programa</p><h2 id="syllabia-program-elements-title">Elementos visibles en SyllabIA</h2><p>{program.name}</p></div><button className="security-icon-button" type="button" onClick={onClose} aria-label="Cerrar configuración"><XMarkIcon aria-hidden="true" /></button></div>
    <div className="syllabia-program-elements-body"><p className="syllabia-program-elements-help">Activa los componentes que este programa debe diligenciar y mostrar en SyllabIA. Esta selección solo aplica a este programa; si no se había configurado, todos los elementos aparecen activos.</p><div className="syllabia-program-elements-grid">{syllabiaElementOptions.map((option) => { const active = selected.includes(option.code); return <label className={`syllabia-program-element-option${active ? " is-active" : ""}`} key={option.code}><span><strong>{option.label}</strong><small>{option.description}</small></span><input type="checkbox" checked={active} onChange={() => toggle(option.code)} disabled={saving} /><i aria-hidden="true" /></label>; })}</div></div>
    <div className="security-dialog-actions"><button className="button button-secondary" type="button" onClick={onClose} disabled={saving}>Cancelar</button><button className="button" type="button" onClick={() => void save()} disabled={saving}><CheckIcon aria-hidden="true" />{saving ? "Guardando…" : "Aceptar"}</button></div>
  </dialog>;
}

