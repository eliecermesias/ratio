"use client";

import { useState } from "react";
import { CheckCircleIcon, ChevronDownIcon, ExclamationTriangleIcon } from "@heroicons/react/24/outline";
import { saveProgramCurricularConfiguration } from "./actions";

type Program = {
  id: number;
  institutionName: string;
  name: string;
  periodCount: number | null;
  periodLabel: string;
  periodDurationWeeks: number | null;
  documentLabel: string;
};

export function ProgramConfigGrid({ programs }: { programs: Program[] }) {
  const [statuses, setStatuses] = useState<Record<number, string>>({});
  const groups = Array.from(programs.reduce((map, program) => map.set(program.institutionName, [...(map.get(program.institutionName) ?? []), program]), new Map<string, Program[]>()));
  const [openInstitution, setOpenInstitution] = useState<string | null>(groups[0]?.[0] ?? null);

  async function save(programId: number, form: HTMLFormElement) {
    setStatuses((current) => ({ ...current, [programId]: "Guardando…" }));
    try {
      await saveProgramCurricularConfiguration(new FormData(form));
      setStatuses((current) => ({ ...current, [programId]: "Guardado" }));
    } catch (error) {
      setStatuses((current) => ({ ...current, [programId]: error instanceof Error ? error.message : "No se pudo guardar" }));
    }
  }

  return <div className="settings-ies-groups"><p className="settings-grid-hint">Edita cualquier campo; los cambios se guardan automáticamente al salir o seleccionar una opción.</p>{groups.map(([institutionName, institutionPrograms]) => <details className="settings-ies-group" key={institutionName} open={openInstitution === institutionName}><summary onClick={(event) => { event.preventDefault(); setOpenInstitution((current) => current === institutionName ? null : institutionName); }}><span><small>Institución de educación superior</small><strong>{institutionName}</strong></span><span className="settings-ies-summary-meta">{institutionPrograms.length} programa{institutionPrograms.length === 1 ? "" : "s"}<ChevronDownIcon aria-hidden="true" /></span></summary><div className="settings-table-wrap"><table className="settings-editable-table"><caption>Configuración curricular</caption><thead><tr><th aria-label="Estado de configuración" /><th>Programa</th><th>Periodos</th><th>Nombre del periodo</th><th>Semanas</th><th>Etiqueta curricular</th></tr></thead><tbody>{institutionPrograms.map((program) => { const configured = Boolean(program.periodCount && program.periodCount > 0); const StatusIcon = configured ? CheckCircleIcon : ExclamationTriangleIcon; return <tr key={program.id}><td data-label="Estado"><StatusIcon className={`settings-program-status-icon ${configured ? "is-configured" : "is-pending"}`} aria-label={configured ? "Programa configurado" : "Programa pendiente de configurar"} title={configured ? "Configurado" : "Pendiente de configurar"} /><span className="settings-program-save-status" role="status">{statuses[program.id] ?? ""}</span></td><td data-label="Programa"><span className="settings-program-name">{program.name}</span></td><td data-label="Periodos"><form id={`program-config-${program.id}`}><input type="hidden" name="programId" value={program.id} /><input className="settings-table-input settings-table-number" type="number" name="periodCount" min="1" max="20" defaultValue={program.periodCount ?? ""} placeholder="Ej. 10" required onBlur={(event) => { void save(program.id, event.currentTarget.form!); }} /></form></td><td data-label="Nombre del periodo"><select form={`program-config-${program.id}`} name="periodLabel" defaultValue={program.periodLabel || "Semestre"} onChange={(event) => { void save(program.id, event.currentTarget.form!); }}><option>Semestre</option><option>Período académico</option><option>Momento</option><option>Módulo</option><option>Trimestre</option><option>Año</option></select></td><td data-label="Semanas"><input form={`program-config-${program.id}`} className="settings-table-input settings-table-number" type="number" name="periodDurationWeeks" min="1" max="52" defaultValue={program.periodDurationWeeks ?? ""} placeholder="Opcional" onBlur={(event) => { void save(program.id, event.currentTarget.form!); }} /></td><td data-label="Etiqueta curricular"><select form={`program-config-${program.id}`} name="documentLabel" defaultValue={program.documentLabel || "Microcurrículo"} onChange={(event) => { void save(program.id, event.currentTarget.form!); }}><option>Microcurrículo</option><option>Programa analítico</option><option>Plan de curso</option><option>Plan de clase</option></select></td></tr>; })}</tbody></table></div></details>)}</div>;
}
