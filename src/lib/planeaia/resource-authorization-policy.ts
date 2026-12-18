import { PlaneaIAServiceError } from "./policy.ts";

export type PlaneaIAResourceDecisionMode = "ORDINARY" | "EXCEPTION";

export type PlaneaIAResponsibilityScope = {
  code: string;
  scopeType: string;
  scopeId: number | null;
};

export function assertPlaneaIAResourceDecisionAuthorization(input: {
  responsibilities: PlaneaIAResponsibilityScope[];
  programId: number;
  facultyId: number | null;
  toStatus: string;
  mode: PlaneaIAResourceDecisionMode;
  note?: string | null;
}) {
  if (input.mode === "EXCEPTION") throw new PlaneaIAServiceError("INVALID_SCOPE", "Decanatura y vicerrectoría tienen acceso de consulta; la decisión permanece en dirección de programa.");

  const director = input.responsibilities.some((responsibility) => responsibility.code === "DIRECTOR_PROGRAMA" && responsibility.scopeType === "PROGRAM" && responsibility.scopeId === input.programId);
  if (!director) throw new PlaneaIAServiceError("INVALID_SCOPE", "Solo el director responsable del programa puede tramitar solicitudes ordinarias.");
  return "DIRECTOR_PROGRAM" as const;
}
