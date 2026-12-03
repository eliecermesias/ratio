"use client";

import { useEffect, useRef, useState } from "react";
import { requestMissingProgram } from "@/app/configuracion/instituciones/actions";

type InstitutionOption = { id: string; name: string };

export function MissingProgramRequest({ institutions }: { institutions: InstitutionOption[] }) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  if (!institutions.length) return null;

  return <>
    <section className="missing-program-panel">
      <div><p className="eyebrow">¿No encuentras tu programa?</p><h2>Solicita que lo revisemos</h2><p>La petición se envía al superadministrador para validación.</p></div>
      <button className="button button-secondary" type="button" onClick={() => setOpen(true)}>Solicitar programa faltante</button>
    </section>
    <dialog ref={dialog} className="missing-program-dialog" aria-labelledby="missing-program-title" onClose={() => setOpen(false)} onCancel={event => { event.preventDefault(); setOpen(false); }} onClick={event => { if (event.target === event.currentTarget) setOpen(false); }}>
      <header className="missing-program-dialog-header">
        <div><p className="eyebrow">Solicitud al superadministrador</p><h2 id="missing-program-title">Reportar programa faltante</h2><p>La información será validada antes de agregarla al catálogo.</p></div>
        <button type="button" className="program-dialog-close" aria-label="Cerrar ventana" onClick={() => setOpen(false)}>×</button>
      </header>
      <form action={requestMissingProgram} className="missing-program-form missing-program-modal-form" onSubmit={() => setOpen(false)}>
        <label>Institución<select name="institutionId" required>{institutions.map(institution => <option key={institution.id} value={institution.id}>{institution.name}</option>)}</select></label>
        <label>Nombre del programa<input name="programName" required minLength={3} maxLength={160} /></label>
        <label>Código SNIES<input name="sniesCode" /></label>
        <label>Ubicación<input name="location" /></label>
        <label className="missing-comment">Comentario<textarea name="comment" maxLength={2000} /></label>
        <footer className="missing-program-dialog-footer"><button className="button button-secondary" type="button" onClick={() => setOpen(false)}>Cancelar</button><button className="button button-primary" type="submit">Enviar solicitud</button></footer>
      </form>
    </dialog>
  </>;
}
