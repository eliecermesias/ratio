export type PlaneaIASessionPlanProposal = {
  objective: string;
  pedagogicalRationale: string;
  sequence: Array<{ order: number; phase: string; activity: string; minutes: number; methodology: string }>;
  materials: string[];
  formativeAssessment: string;
  teacherQuestions: string[];
  studentEvidence: string;
  differentiation: string[];
  alternatives: string[];
  constraints: string[];
};

export function parsePlaneaIASessionPlanProposal(response: string): PlaneaIASessionPlanProposal {
  const candidate = response.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  let parsed: unknown;
  try { parsed = JSON.parse(candidate); } catch { throw new Error("La respuesta de IA no tiene el formato estructurado esperado."); }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("La propuesta de IA no es un objeto válido.");
  const record = parsed as Record<string, unknown>;
  const objective = typeof record.objective === "string" ? record.objective.trim() : "";
  const pedagogicalRationale = typeof record.pedagogicalRationale === "string" ? record.pedagogicalRationale.trim() : "La propuesta conecta los temas con una aplicación activa y una evidencia de aprendizaje.";
  const sequence = Array.isArray(record.sequence) ? record.sequence.flatMap((item, index) => { const value = item && typeof item === "object" ? item as Record<string, unknown> : {}; const activity = typeof value.activity === "string" ? value.activity.trim() : ""; const minutes = Number(value.minutes); const methodology = typeof value.methodology === "string" ? value.methodology.trim() : ""; const rawPhase = typeof value.phase === "string" ? value.phase.trim() : ""; const phase = rawPhase || (index === 0 ? "Apertura" : index === (Array.isArray(record.sequence) ? record.sequence.length - 1 : index) ? "Cierre" : "Desarrollo"); return activity && Number.isFinite(minutes) && minutes > 0 ? [{ order: index + 1, phase, activity, minutes, methodology }] : []; }) : [];
  const materials = Array.isArray(record.materials) ? record.materials.filter((item): item is string => typeof item === "string" && item.trim().length > 0).map((item) => item.trim()) : [];
  const formativeAssessment = typeof record.formativeAssessment === "string" ? record.formativeAssessment.trim() : "";
  const teacherQuestions = Array.isArray(record.teacherQuestions) ? record.teacherQuestions.filter((item): item is string => typeof item === "string" && item.trim().length > 0).map((item) => item.trim()) : [];
  const studentEvidence = typeof record.studentEvidence === "string" && record.studentEvidence.trim() ? record.studentEvidence.trim() : formativeAssessment;
  const differentiation = Array.isArray(record.differentiation) ? record.differentiation.filter((item): item is string => typeof item === "string" && item.trim().length > 0).map((item) => item.trim()) : [];
  const alternatives = Array.isArray(record.alternatives) ? record.alternatives.filter((item): item is string => typeof item === "string" && item.trim().length > 0).map((item) => item.trim()) : [];
  const constraints = Array.isArray(record.constraints) ? record.constraints.filter((item): item is string => typeof item === "string" && item.trim().length > 0).map((item) => item.trim()) : [];
  if (!objective || !sequence.length || !formativeAssessment) throw new Error("La propuesta de IA está incompleta y debe revisarse o regenerarse.");
  return { objective, pedagogicalRationale, sequence, materials, formativeAssessment, teacherQuestions, studentEvidence, differentiation, alternatives, constraints };
}

export function assertSessionPlanCanBeShared(status: "DRAFT" | "IN_REVIEW" | "APPROVED" | "ARCHIVED", reviewedAt: Date | null) {
  if (status !== "APPROVED" || !reviewedAt) throw new Error("La propuesta debe ser revisada y aprobada por el docente antes de compartirse.");
  return true;
}
