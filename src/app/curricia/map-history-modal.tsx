"use client";

import { useState } from "react";
import { ArrowTopRightOnSquareIcon, ClockIcon, XMarkIcon } from "@heroicons/react/24/outline";

type MapSummary = {
  id: number;
  version: number;
  status: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  courses: number;
  credits: number;
  prerequisites: number;
};

const statusLabel: Record<string, string> = { DRAFT: "Borrador", IN_REVIEW: "En revisión", APPROVED: "Aprobada", CURRENT: "Vigente", OBSOLETE: "Obsoleta", ARCHIVED: "Archivada" };

export function MapHistoryModal({ programName, maps }: { programName: string; maps: MapSummary[] }) {
  const [open, setOpen] = useState(false);
  return <>
    <button className="button button-secondary button-small curricia-history-trigger" type="button" onClick={() => setOpen(true)}><ClockIcon aria-hidden="true" /> Historial de mallas</button>
    {open && <div className="curricia-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}><div className="curricia-modal curricia-map-history-modal" role="dialog" aria-modal="true" aria-labelledby="map-history-title"><div className="curricia-modal-heading"><h2 id="map-history-title">Historial de mallas</h2><button className="curricia-icon-button" type="button" aria-label="Cerrar historial de mallas" onClick={() => setOpen(false)}> <XMarkIcon aria-hidden="true" /></button></div><p className="curricia-map-history-context">{programName}</p><div className="curricia-map-history-table-wrap"><table className="curricia-map-history-table"><caption>Versiones de la malla curricular</caption><thead><tr><th>Versión</th><th>Estado</th><th>Actualizada</th><th>Cursos</th><th>Créditos</th><th>Prerrequisitos</th><th>Vista</th></tr></thead><tbody>{maps.map((map) => <tr key={map.id} className={map.status === "CURRENT" ? "is-current" : ""}><td data-label="Versión"><strong>v{map.version}</strong>{map.status === "CURRENT" && <span className="curricia-map-current-label">Actual</span>}</td><td data-label="Estado"><span className={`status-pill status-${map.status.toLowerCase()}`}>{statusLabel[map.status] ?? map.status}</span></td><td data-label="Actualizada">{new Date(map.updatedAt).toLocaleDateString("es-CO")}</td><td data-label="Cursos">{map.courses}</td><td data-label="Créditos">{map.credits}</td><td data-label="Prerrequisitos">{map.prerequisites}</td><td data-label="Vista"><a className="curricia-map-print-link" href={`/curricia/mallas/print?mapId=${map.id}`} target="_blank" rel="noreferrer" aria-label={`Abrir versión ${map.version} para imprimir`} title="Abrir vista imprimible"><ArrowTopRightOnSquareIcon aria-hidden="true" /></a></td></tr>)}</tbody></table></div></div></div>}
  </>;
}
