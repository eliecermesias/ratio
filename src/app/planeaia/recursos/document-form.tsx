"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";

type RequestOption = { id: number; label: string };
function SubmitButton() { const { pending } = useFormStatus(); return <button type="submit" className="button button-primary" disabled={pending}>{pending ? "Generando…" : "Generar documento"}</button>; }

export function PlaneaIAResourceDocumentForm({ requests, action }: { requests: RequestOption[]; action: (formData: FormData) => Promise<void> }) {
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [name, setName] = useState("");
  const nameError = touched.fullName && !name.trim() ? "Ingresa el nombre completo del destinatario." : "";
  return <form className="planeaia-document-form" action={action} onSubmit={() => setTouched({ fullName: true })}>
    <div className="planeaia-form-field"><label htmlFor="document-request">Solicitud base <span aria-hidden="true">*</span></label><select id="document-request" name="requestId" required disabled={!requests.length}><option value="">Selecciona una solicitud enviada</option>{requests.map((request) => <option key={request.id} value={request.id}>{request.label}</option>)}</select><small>El contenido se reconstruye desde la versión guardada de la solicitud.</small></div>
    <div className="planeaia-form-field"><label htmlFor="recipient-full-name">Nombre completo <span aria-hidden="true">*</span></label><input id="recipient-full-name" name="fullName" value={name} onChange={(event) => setName(event.target.value)} onBlur={() => setTouched((current) => ({ ...current, fullName: true }))} aria-invalid={Boolean(nameError)} aria-describedby={nameError ? "recipient-full-name-error" : undefined} required />{nameError ? <small id="recipient-full-name-error" className="planeaia-field-error" role="alert">{nameError}</small> : null}</div>
    <div className="planeaia-document-form-grid"><div className="planeaia-form-field"><label htmlFor="recipient-role">Cargo o rol</label><input id="recipient-role" name="roleTitle" /></div><div className="planeaia-form-field"><label htmlFor="recipient-organization">Organización</label><input id="recipient-organization" name="organization" /></div><div className="planeaia-form-field"><label htmlFor="recipient-email">Correo electrónico</label><input id="recipient-email" name="email" type="email" /></div><div className="planeaia-form-field"><label htmlFor="recipient-address">Dirección</label><input id="recipient-address" name="address" /></div></div>
    <div className="planeaia-form-field"><label htmlFor="document-type">Tipo de documento</label><select id="document-type" name="documentType" defaultValue="SOLICITUD_RECURSOS"><option value="SOLICITUD_RECURSOS">Solicitud de recursos</option><option value="MEMORANDO_ACADEMICO">Memorando académico</option></select></div><input type="hidden" name="format" value="HTML_PRINTABLE" /><div className="planeaia-dialog-actions"><SubmitButton /></div>
  </form>;
}
