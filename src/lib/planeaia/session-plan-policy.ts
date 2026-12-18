export type PlaneaIASessionPlanProposal = {
  objective: string;
  sequence: Array<{ order: number; activity: string; minutes: number; methodology: string }>;
  materials: string[];
  formativeAssessment: string;
  constraints: string[];
};

export function parsePlaneaIASessionPlanProposal(response: string): PlaneaIASessionPlanProposal {
  const candidate = response.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  let parsed: unknown;
  try { parsed = JSON.parse(candidate); } catch { throw new Error("La respuesta de IA no tiene el formato estructurado esperado."); }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("La propuesta de IA no es un objeto válido.");
  const record = parsed as Record<string, unknown>;
  const objective = typeof record.objective === "string" ? record.objective.trim() : "";
  const sequence = Array.isArray(record.sequence) ? record.sequence.flatMap((item, index) => { const value = item && typeof item === "object" ? item as Record<string, unknown> : {}; const activity = typeof value.activity === "string" ? value.activity.trim() : ""; const minutes = Number(value.minutes); const methodology = typeof value.methodology === "string" ? value.methodology.trim() : ""; return activity && Number.isFinite(minutes) && minutes > 0 ? [{ order: index + 1, activity, minutes, methodology }] : []; }) : [];
  const materials = Array.isArray(record.materials) ? record.materials.filter((item): item is string => typeof item === "string" && item.trim().length > 0).map((item) => item.trim()) : [];
  const formativeAssessment = typeof record.formativeAssessment === "string" ? record.formativeAssessment.trim() : "";
  const constraints = Array.isArray(record.constraints) ? record.constraints.filter((item): item is string => typeof item === "string" && item.trim().length > 0).map((item) => item.trim()) : [];
  if (!objective || !sequence.length || !formativeAssessment) throw new Error("La propuesta de IA está incompleta y debe revisarse o regenerarse.");
  return { objective, sequence, materials, formativeAssessment, constraints };
}

export function assertSessionPlanCanBeShared(status: "DRAFT" | "IN_REVIEW" | "APPROVED" | "ARCHIVED", reviewedAt: Date | null) {
  if (status !== "APPROVED" || !reviewedAt) throw new Error("La propuesta debe ser revisada y aprobada por el docente antes de compartirse.");
  return true;
}
