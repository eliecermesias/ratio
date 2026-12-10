"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { AdjustmentsHorizontalIcon, PencilSquareIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { syncProfileResponsibilitiesAction } from "./actions";

type Responsibility = { id: number; code: string; name: string };

export function ProfileResponsibilityEditor({ institutionId, profileId, profileName, responsibilities, currentIds, canManage, compact = false }: { institutionId: number; profileId: number; profileName: string; responsibilities: Responsibility[]; currentIds: number[]; canManage: boolean; compact?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState(() => new Set(currentIds));
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const visible = responsibilities.filter((item) => `${item.code} ${item.name}`.toLocaleLowerCase("es-CO").includes(query.toLocaleLowerCase("es-CO")));
  useEffect(() => { if (open) dialogRef.current?.showModal(); else if (dialogRef.current?.open) dialogRef.current.close(); }, [open]);
  if (!canManage) return <span className="security-muted">Solo consulta</span>;
  return <><button className="security-icon-button" type="button" title="Editar responsabilidades" aria-label={`Editar responsabilidades de ${profileName}`} onClick={() => { setError(""); setSelectedIds(new Set(currentIds)); setOpen(true); }}>{compact ? <AdjustmentsHorizontalIcon aria-hidden="true" /> : <><PencilSquareIcon aria-hidden="true" /> Editar responsabilidades</>}</button>{open && <dialog ref={dialogRef} className="security-management-dialog security-profile-modal" aria-labelledby={`profile-responsibility-title-${profileId}`} onCancel={(event) => { event.preventDefault(); setOpen(false); }}><div className="security-dialog-heading"><div><p className="eyebrow">Perfil global</p><h2 id={`profile-responsibility-title-${profileId}`}>{profileName}</h2></div><button className="security-icon-button" type="button" aria-label="Cerrar modal" onClick={() => setOpen(false)}><XMarkIcon aria-hidden="true" /></button></div><form className="security-form" onSubmit={(event) => { event.preventDefault(); const form = new FormData(event.currentTarget); form.set("institutionId", String(institutionId)); form.set("profileId", String(profileId)); for (const id of selectedIds) form.append("responsibilityId", String(id)); setError(""); startTransition(() => { void syncProfileResponsibilitiesAction(form).then(async () => { setOpen(false); await Swal.fire({ icon: "success", title: "Responsabilidades actualizadas", text: "La asignación del perfil se guardó correctamente.", timer: 1600, showConfirmButton: false }); router.refresh(); }).catch(async (caught) => { const message = caught instanceof Error ? caught.message : "No fue posible guardar las responsabilidades."; setError(message); await Swal.fire({ icon: "error", title: "No se pudo guardar", text: message }); }); }); }}><label>Buscar responsabilidad<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Código o nombre" /></label><p className="security-form-hint" aria-live="polite">{selectedIds.size} responsabilidades seleccionadas</p><fieldset className="security-permission-checklist"><legend>Responsabilidades disponibles</legend>{visible.map((item) => <label className="security-check" key={item.id}><input type="checkbox" checked={selectedIds.has(item.id)} onChange={(event) => setSelectedIds((current) => { const next = new Set(current); if (event.currentTarget.checked) next.add(item.id); else next.delete(item.id); return next; })} /><span><strong>{item.name}</strong><small>{item.code}</small></span></label>)}{visible.length === 0 && <p className="security-empty-state">No hay responsabilidades con este filtro.</p>}</fieldset>{error && <p className="security-form-error" role="alert">{error}</p>}<div className="security-dialog-actions"><button className="button button-secondary" type="button" onClick={() => setOpen(false)}>Cancelar</button><button className="button" type="submit" disabled={pending}>{pending ? "Guardando…" : "Guardar responsabilidades"}</button></div></form></dialog>}</>;
}
