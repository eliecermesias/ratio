"use client";

import { useEffect, useState } from "react";
import Swal from "sweetalert2";

type SyncProgress = {
  status: "QUEUED" | "RUNNING" | "SUCCEEDED" | "PARTIAL" | "FAILED";
  stage: string;
  progressPercent: number;
  processedItems: number;
  totalItems: number;
  heartbeatAt: string;
  startedAt: string;
  finishedAt: string | null;
  safeMessage: string | null;
  createdCount: number;
  updatedCount: number;
  unchangedCount: number;
  inconsistentCount: number;
  failedCount: number;
};

const steps = [
  { key: "DOWNLOADING", shortLabel: "Descarga", label: "Descargando catálogo oficial" },
  { key: "VALIDATING", shortLabel: "Validación", label: "Validando registros" },
  { key: "DOMAIN_DISCOVERY", shortLabel: "Dominios", label: "Analizando dominios institucionales" },
  { key: "COMPARING", shortLabel: "Comparación", label: "Comparando con el catálogo vigente" },
  { key: "APPLYING", shortLabel: "Aplicación", label: "Aplicando cambios" },
  { key: "COMPLETED", shortLabel: "Cierre", label: "Finalizada" },
] as const;

const stageLabels: Record<string, string> = {
  QUEUED: "En cola",
  ...Object.fromEntries(steps.map(({ key, label }) => [key, label])),
  FAILED: "Sincronización fallida",
};

const statusLabels: Record<SyncProgress["status"], string> = {
  QUEUED: "En cola",
  RUNNING: "En curso",
  SUCCEEDED: "Completada",
  PARTIAL: "Completada con incidencias",
  FAILED: "Fallida",
};

export function CatalogSyncProgress({ runId }: { runId: string }) {
  const [progress, setProgress] = useState<SyncProgress | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let mounted = true;
    let timer: ReturnType<typeof setTimeout>;
    const refresh = async () => {
      try {
        const response = await fetch(`/api/admin/catalog-sync/${encodeURIComponent(runId)}`, { cache: "no-store" });
        if (!response.ok) throw new Error("No se pudo recuperar el avance");
        const result = await response.json() as SyncProgress;
        if (!mounted) return;
        setProgress(result);
        setUnavailable(false);
        if (result.status === "QUEUED" || result.status === "RUNNING") timer = setTimeout(refresh, 2_000);
      } catch {
        if (mounted) setUnavailable(true);
      }
    };
    void refresh();
    return () => { mounted = false; clearTimeout(timer); };
  }, [runId]);

  useEffect(() => {
    if (!progress || progress.status === "QUEUED" || progress.status === "RUNNING") return;
    const alertKey = `ratio:catalog-sync-alert:${runId}`;
    if (window.sessionStorage.getItem(alertKey)) return;
    window.sessionStorage.setItem(alertKey, "shown");
    const partial = progress.status === "PARTIAL";
    const failed = progress.status === "FAILED";
    void Swal.fire({
      icon: failed ? "error" : partial ? "warning" : "success",
      title: failed ? "No se pudo completar la sincronización" : partial ? "Sincronización completada con incidencias" : "Catálogo actualizado",
      text: progress.safeMessage ?? (failed ? "El catálogo anterior se conserva." : "La sincronización terminó correctamente."),
      footer: `${progress.createdCount.toLocaleString("es-CO")} nuevas · ${progress.updatedCount.toLocaleString("es-CO")} cambios · ${progress.unchangedCount.toLocaleString("es-CO")} sin cambios · ${progress.inconsistentCount.toLocaleString("es-CO")} incidencias · ${progress.failedCount.toLocaleString("es-CO")} errores`,
      confirmButtonText: "Cerrar",
      confirmButtonColor: "#0a8c7e",
    });
  }, [progress, runId]);

  const currentStep = progress ? steps.findIndex(({ key }) => key === progress.stage) : -1;
  const percent = Math.max(0, Math.min(100, progress?.progressPercent ?? 0));
  const headingId = `catalog-sync-progress-${runId}`;

  return <section aria-labelledby={headingId} className="catalog-sync-progress">
    <header className="catalog-sync-progress-header">
      <h3 id={headingId}>Progreso de sincronización</h3>
      {progress ? <span className={`catalog-sync-status catalog-sync-status-${progress.status.toLowerCase()}`}>{statusLabels[progress.status]}</span> : null}
    </header>
    {unavailable ? <p role="alert">No pudimos consultar la ejecución. Actualiza esta página para reintentar.</p> : null}
    {progress ? <>
      <div className="catalog-sync-progress-summary">
        <strong>{stageLabels[progress.stage] ?? "Sincronizando catálogo"}</strong>
        <span>{percent}%</span>
      </div>
      <div
        aria-label="Progreso de sincronización"
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={percent}
        aria-valuetext={`${percent} %, ${stageLabels[progress.stage] ?? "Sincronizando catálogo"}`}
        className="catalog-sync-linear-track"
        role="progressbar"
      >
        <span className="catalog-sync-linear-fill" style={{ width: `${percent}%` }} />
      </div>
      <ol aria-label="Etapas de sincronización" className="catalog-sync-steps">
        {steps.map((step, index) => {
          const completed = progress.status === "SUCCEEDED" || progress.status === "PARTIAL" || (progress.status === "RUNNING" && currentStep > index);
          const active = progress.status === "RUNNING" && currentStep === index;
          return <li aria-current={active ? "step" : undefined} className={`${completed ? "is-complete" : ""} ${active ? "is-current" : ""}`} key={step.key}>
            <span aria-hidden="true" className="catalog-sync-step-marker">{completed ? "✓" : index + 1}</span>
            <span className="catalog-sync-step-label">{step.shortLabel}</span>
          </li>;
        })}
      </ol>
      <p className="catalog-sync-progress-detail">
        {progress.processedItems.toLocaleString("es-CO")} de {progress.totalItems.toLocaleString("es-CO")} registros
        {progress.startedAt ? <> · inicio {new Date(progress.startedAt).toLocaleTimeString("es-CO")}</> : null}
      </p>
      {progress.safeMessage ? <p className="catalog-sync-progress-message" role={progress.status === "FAILED" ? "alert" : "status"}>{progress.safeMessage}</p> : null}
      {progress.finishedAt ? <p className="catalog-sync-progress-results">{progress.createdCount} nuevas · {progress.updatedCount} cambios · {progress.unchangedCount} sin cambios · {progress.inconsistentCount} incidencias · {progress.failedCount} errores</p> : null}
    </> : !unavailable ? <p className="catalog-sync-progress-detail">Consultando estado de la ejecución…</p> : null}
  </section>;
}
