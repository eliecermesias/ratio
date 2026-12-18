"use client";

import { useMemo, useState } from "react";

export type PlaneaIAResourceRequestRow = {
  id: number;
  program: string;
  faculty: string;
  course: string;
  period: string;
  requester: string;
  resources: string;
  neededRange: string;
  status: string;
  updatedAt: string;
};

const statusLabels: Record<string, string> = { DRAFT: "Borrador", SUBMITTED: "Enviada", IN_REVIEW: "En revisión", APPROVED: "Aprobada", APPROVED_WITH_CHANGES: "Aprobada con cambios", REJECTED: "Rechazada" };

export function PlaneaIAResourceRequestTable({ rows, accessLabel }: { rows: PlaneaIAResourceRequestRow[]; accessLabel: string }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("ALL");
  const filtered = useMemo(() => { const normalized = query.trim().toLocaleLowerCase("es"); return rows.filter((row) => (status === "ALL" || row.status === status) && (!normalized || Object.values(row).some((value) => String(value).toLocaleLowerCase("es").includes(normalized)))); }, [query, rows, status]);
  return <section className="planeaia-readonly-table" aria-labelledby="planeaia-recursos-title"><div className="planeaia-readonly-heading"><div><p className="eyebrow">Consulta institucional · modo lectura</p><h2 id="planeaia-recursos-title">Solicitudes de recursos</h2><p>{accessLabel}. Las decisiones y reservas se gestionan desde el flujo autorizado de dirección de programa.</p></div><div className="planeaia-resource-filters"><label>Buscar solicitudes<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Curso, programa, recurso o docente" /></label><label>Estado<select value={status} onChange={(event) => setStatus(event.target.value)}><option value="ALL">Todos</option>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label></div></div>{filtered.length ? <div className="planeaia-readonly-table-wrap"><table><caption className="sr-only">Solicitudes de recursos visibles para el alcance institucional</caption><thead><tr><th>Programa / curso</th><th>Período</th><th>Solicitante</th><th>Recursos solicitados</th><th>Necesidad</th><th>Estado</th><th>Actualizada</th></tr></thead><tbody>{filtered.map((row) => <tr key={row.id}><td data-label="Programa / curso"><strong>{row.course}</strong><small>{row.program}{row.faculty ? ` · ${row.faculty}` : ""}</small></td><td data-label="Período">{row.period}</td><td data-label="Solicitante">{row.requester}</td><td data-label="Recursos solicitados">{row.resources}</td><td data-label="Necesidad">{row.neededRange}</td><td data-label="Estado"><span className={`planeaia-status planeaia-status-${row.status.toLowerCase()}`}>{statusLabels[row.status] ?? row.status}</span></td><td data-label="Actualizada">{row.updatedAt}</td></tr>)}</tbody></table></div> : <div className="planeaia-readonly-empty" role="status"><strong>No hay solicitudes para este alcance.</strong><p>Prueba otro filtro o espera a que una solicitud sea enviada por el docente.</p></div>}</section>;
}
