"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import { ArchiveBoxIcon, CheckIcon, ChevronDownIcon, PlusIcon, TrashIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { confirmTableDelete, notifyTableError, notifyTableSaved } from "@/components/sweet-alert-feedback";
import { archiveAcademicPeriod, deleteAcademicPeriod, saveAcademicPeriod } from "./actions";

type Period = {
  id: number;
  institutionId: number;
  code: string;
  name: string;
  startsAt: string;
  endsAt: string;
  status: "PLANNED" | "OPEN" | "CLOSED" | "ARCHIVED";
  isCurrent: boolean;
};

const statusLabel = { PLANNED: "Planeado", OPEN: "Abierto", CLOSED: "Cerrado", ARCHIVED: "Archivado" } as const;

export function PeriodConfigGrid({ institutions, periods }: { institutions: Array<{ id: number; name: string }>; periods: Period[] }) {
  const [openInstitution, setOpenInstitution] = useState<number | null>(institutions[0]?.id ?? null);
  const [addingInstitution, setAddingInstitution] = useState<number | null>(null);
  const [editing, setEditing] = useState<Record<string, boolean>>({});
  const groupedPeriods = (institutionId: number) => periods.filter((period) => period.institutionId === institutionId);

  async function save(period: Period, field: "name" | "startsAt" | "endsAt" | "status", value: string) {
    const form = new FormData();
    form.set("institutionId", String(period.institutionId));
    form.set("code", period.code);
    form.set("name", field === "name" ? value : period.name);
    form.set("startsAt", field === "startsAt" ? value : formatDate(period.startsAt));
    form.set("endsAt", field === "endsAt" ? value : formatDate(period.endsAt));
    form.set("status", field === "status" ? value : period.status);
    try {
      await saveAcademicPeriod(form);
      await notifyTableSaved("Período actualizado");
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo guardar el período.";
      await notifyTableError(message);
      return false;
    }
  }
  async function addPeriod(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try { await saveAcademicPeriod(new FormData(event.currentTarget)); setAddingInstitution(null); await notifyTableSaved("Período creado"); }
    catch (error) { await notifyTableError(error instanceof Error ? error.message : "No se pudo crear el período."); }
  }

  const editKey = (periodId: number, field: string) => `${field}-${periodId}`;
  const beginEdit = (periodId: number, field: string) => setEditing((current) => ({ ...current, [editKey(periodId, field)]: true }));
  const finishEdit = async (period: Period, field: "name" | "startsAt" | "endsAt" | "status", value: string) => {
    if (await save(period, field, value)) setEditing((current) => ({ ...current, [editKey(period.id, field)]: false }));
  };
  const activateOnKey = (event: KeyboardEvent, periodId: number, field: string) => {
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); beginEdit(periodId, field); }
  };
  const finishOnKey = (event: KeyboardEvent<HTMLInputElement | HTMLSelectElement>) => {
    if (event.key === "Enter") { event.preventDefault(); event.currentTarget.blur(); }
    if (event.key === "Escape") { event.preventDefault(); setEditing((current) => ({ ...current, [event.currentTarget.dataset.editKey ?? ""]: false })); }
  };
  const formatDate = (value: string) => {
    const [year, month, day] = value.slice(0, 10).split("-");
    return `${day}/${month}/${year}`;
  };
  const formatLongDate = (value: string) => new Intl.DateTimeFormat("es-CO", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${value.slice(0, 10)}T00:00:00Z`));

  return <div className="settings-period-groups">
    {institutions.map((institution) => {
      const institutionPeriods = groupedPeriods(institution.id);
      return <details className="settings-period-group" key={institution.id} open={openInstitution === institution.id}>
        <summary onClick={(event) => { event.preventDefault(); setOpenInstitution((current) => current === institution.id ? null : institution.id); }}>
          <span><small>Institución de educación superior</small><strong>{institution.name}</strong></span>
          <span className="settings-ies-summary-meta">{institutionPeriods.length} periodo{institutionPeriods.length === 1 ? "" : "s"}<ChevronDownIcon aria-hidden="true" /></span>
        </summary>
        <div className="settings-period-group-body">
          <div className="settings-period-grid-toolbar"><div><strong>Periodos registrados</strong><span>Haz doble clic en un nombre o fecha para editar y guardar automáticamente.</span></div><button className="settings-primary-button settings-period-icon-button settings-period-add-button" type="button" onClick={() => setAddingInstitution((current) => current === institution.id ? null : institution.id)} aria-label={`Agregar periodo en ${institution.name}`} data-tooltip="Agregar periodo" title="Agregar periodo"><PlusIcon aria-hidden="true" /></button></div>
          <div className="settings-period-timeline" aria-label={`Línea temporal de ${institution.name}`}>
            {institutionPeriods.slice().sort((a, b) => a.startsAt.localeCompare(b.startsAt)).map((period) => <span className={period.isCurrent ? "is-current" : ""} key={period.id}><i aria-hidden="true" />{period.code}</span>)}
          </div>
          <div className="settings-period-table-wrap">
            <table className="settings-period-table">
              <caption className="sr-only">Periodos registrados de {institution.name}</caption>
              <thead><tr><th>Código</th><th>Nombre</th><th>Fecha inicial</th><th>Fecha final</th><th>Actual</th><th>Estado</th><th>Acciones</th></tr></thead>
              <tbody>{addingInstitution === institution.id && <tr className="settings-period-add-row">
                <td data-label="Código"><form id={`period-add-${institution.id}`} onSubmit={addPeriod}><input type="hidden" name="institutionId" value={institution.id} /><input className="settings-period-inline-input" name="code" placeholder="2026A" pattern="[0-9]{4}[A-Za-z]" aria-label="Código del nuevo periodo" required /></form></td>
                <td data-label="Nombre"><input form={`period-add-${institution.id}`} className="settings-period-inline-input" name="name" placeholder="Nombre del periodo" aria-label="Nombre del nuevo periodo" required /></td>
                <td data-label="Fecha inicial"><input form={`period-add-${institution.id}`} className="settings-period-inline-input" name="startsAt" placeholder="dd/mm/yyyy" aria-label="Fecha inicial del nuevo periodo (dd/mm/yyyy)" inputMode="numeric" pattern="[0-9]{2}/[0-9]{2}/[0-9]{4}" required /></td>
                <td data-label="Fecha final"><input form={`period-add-${institution.id}`} className="settings-period-inline-input" name="endsAt" placeholder="dd/mm/yyyy" aria-label="Fecha final del nuevo periodo (dd/mm/yyyy)" inputMode="numeric" pattern="[0-9]{2}/[0-9]{2}/[0-9]{4}" required /></td>
                <td data-label="Actual"><span className="settings-period-empty-cell">—</span></td><td data-label="Estado"><select form={`period-add-${institution.id}`} className="settings-period-inline-input" name="status" defaultValue="PLANNED" aria-label="Estado del nuevo periodo"><option value="PLANNED">Planeado</option><option value="OPEN">Abierto</option><option value="CLOSED">Cerrado</option></select></td>
                <td data-label="Acciones"><div className="settings-period-add-actions"><button className="settings-primary-button settings-period-icon-button settings-period-save-button" type="submit" form={`period-add-${institution.id}`} aria-label="Guardar nuevo periodo" data-tooltip="Guardar" title="Guardar"><CheckIcon aria-hidden="true" /></button><button className="settings-tertiary-button settings-period-icon-button settings-period-cancel-button" type="button" onClick={() => setAddingInstitution(null)} aria-label="Cancelar nuevo periodo" data-tooltip="Cancelar" title="Cancelar"><XMarkIcon aria-hidden="true" /></button></div></td>
              </tr>}{institutionPeriods.map((period) => <tr className={period.isCurrent ? "is-current" : ""} key={period.id}>
                <td data-label="Código"><strong>{period.code}</strong>{period.isCurrent && <span className="settings-current-label">Actual</span>}</td>
                <td data-label="Nombre">{editing[editKey(period.id, "name")] ? <input autoFocus className="settings-period-inline-input" defaultValue={period.name} aria-label={`Nombre de ${period.code}`} data-edit-key={editKey(period.id, "name")} onKeyDown={finishOnKey} onBlur={(event) => { void finishEdit(period, "name", event.currentTarget.value); }} /> : <span className="settings-period-cell-value" role="button" tabIndex={0} onDoubleClick={() => beginEdit(period.id, "name")} onKeyDown={(event) => activateOnKey(event, period.id, "name")} title="Doble clic o Enter para editar">{period.name}</span>}</td>
                <td data-label="Fecha inicial">{editing[editKey(period.id, "startsAt")] ? <input autoFocus className="settings-period-inline-input" defaultValue={formatDate(period.startsAt)} aria-label={`Fecha inicial de ${period.code} (dd/mm/yyyy)`} inputMode="numeric" pattern="[0-9]{2}/[0-9]{2}/[0-9]{4}" data-edit-key={editKey(period.id, "startsAt")} onKeyDown={finishOnKey} onBlur={(event) => { void finishEdit(period, "startsAt", event.currentTarget.value); }} /> : <span className="settings-period-cell-value" role="button" tabIndex={0} onDoubleClick={() => beginEdit(period.id, "startsAt")} onKeyDown={(event) => activateOnKey(event, period.id, "startsAt")} title={`${formatLongDate(period.startsAt)} · Doble clic o Enter para editar`}>{formatDate(period.startsAt)}</span>}</td>
                <td data-label="Fecha final">{editing[editKey(period.id, "endsAt")] ? <input autoFocus className="settings-period-inline-input" defaultValue={formatDate(period.endsAt)} aria-label={`Fecha final de ${period.code} (dd/mm/yyyy)`} inputMode="numeric" pattern="[0-9]{2}/[0-9]{2}/[0-9]{4}" data-edit-key={editKey(period.id, "endsAt")} onKeyDown={finishOnKey} onBlur={(event) => { void finishEdit(period, "endsAt", event.currentTarget.value); }} /> : <span className="settings-period-cell-value" role="button" tabIndex={0} onDoubleClick={() => beginEdit(period.id, "endsAt")} onKeyDown={(event) => activateOnKey(event, period.id, "endsAt")} title={`${formatLongDate(period.endsAt)} · Doble clic o Enter para editar`}>{formatDate(period.endsAt)}</span>}</td>
                <td data-label="Actual"><input className="settings-period-current-field" type="checkbox" checked={period.isCurrent} readOnly aria-label={period.isCurrent ? `${period.code} es el periodo actual` : `${period.code} no es el periodo actual`} /></td>
                <td data-label="Estado">{editing[editKey(period.id, "status")] ? <select autoFocus className="settings-period-inline-input" defaultValue={period.status} aria-label={`Estado de ${period.code}`} data-edit-key={editKey(period.id, "status")} onKeyDown={finishOnKey} onBlur={(event) => { void finishEdit(period, "status", event.currentTarget.value); }}><option value="PLANNED">Planeado</option><option value="OPEN">Abierto</option><option value="CLOSED">Cerrado</option><option value="ARCHIVED">Archivado</option></select> : <span className="settings-period-cell-value" role="button" tabIndex={0} onDoubleClick={() => beginEdit(period.id, "status")} onKeyDown={(event) => activateOnKey(event, period.id, "status")} title="Doble clic o Enter para editar"><span className={`settings-period-chip status-${period.status.toLowerCase()}`}><i aria-hidden="true" />{statusLabel[period.status]}</span></span>}</td>
                <td data-label="Acciones"><div className="settings-period-actions">{period.status !== "ARCHIVED" && <form onSubmit={async (event) => { event.preventDefault(); if (!await confirmTableDelete(`El período ${period.code} quedará archivado y conservará su historial.`)) return; try { await archiveAcademicPeriod(new FormData(event.currentTarget)); await notifyTableSaved("Período archivado"); } catch (error) { await notifyTableError(error instanceof Error ? error.message : "No se pudo archivar el período."); } }}><input type="hidden" name="id" value={period.id} /><button className="settings-tertiary-button settings-period-icon-button settings-period-archive-button" type="submit" aria-label={`Archivar ${period.code}`} data-tooltip="Archivar" title="Archivar"><ArchiveBoxIcon aria-hidden="true" /></button></form>}{!period.isCurrent && <form onSubmit={async (event) => { event.preventDefault(); if (!await confirmTableDelete(`Eliminar ${period.code} es permanente. Solo se podrá eliminar si no tiene datos asociados.`)) return; try { await deleteAcademicPeriod(new FormData(event.currentTarget)); await notifyTableSaved("Período eliminado"); } catch (error) { await notifyTableError(error instanceof Error ? error.message : "No se pudo eliminar el período."); } }}><input type="hidden" name="id" value={period.id} /><button className="settings-tertiary-button settings-period-icon-button settings-period-delete-button" type="submit" aria-label={`Eliminar ${period.code}`} data-tooltip="Eliminar" title="Eliminar"><TrashIcon aria-hidden="true" /></button></form>}</div></td>
              </tr>)}</tbody>
            </table>
          </div>
        </div>
      </details>;
    })}
  </div>;
}
