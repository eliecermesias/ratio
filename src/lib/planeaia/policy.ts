import type { PlaneaIAResourceRequestStatus } from "../../generated/prisma/client.ts";

export class PlaneaIAServiceError extends Error {
  readonly code: "INVALID_SCOPE" | "INVALID_INPUT" | "INVALID_TRANSITION" | "NOT_FOUND";

  constructor(code: PlaneaIAServiceError["code"], message: string) {
    super(message);
    this.name = "PlaneaIAServiceError";
    this.code = code;
  }
}

const transitions: Record<PlaneaIAResourceRequestStatus, PlaneaIAResourceRequestStatus[]> = {
  DRAFT: ["SUBMITTED"],
  SUBMITTED: ["IN_REVIEW"],
  IN_REVIEW: ["APPROVED", "APPROVED_WITH_CHANGES", "REJECTED"],
  APPROVED: [],
  APPROVED_WITH_CHANGES: [],
  REJECTED: [],
};

export function assertPlaneaIAResourceRequestTransition(from: PlaneaIAResourceRequestStatus, to: PlaneaIAResourceRequestStatus) {
  if (!transitions[from].includes(to)) throw new PlaneaIAServiceError("INVALID_TRANSITION", `No se puede cambiar una solicitud de ${from} a ${to}.`);
  return to;
}

export function assertPlaneaIAInstitutionScope(values: Array<number | null | undefined>) {
  const defined = values.filter((value): value is number => value !== null && value !== undefined);
  if (!defined.length || defined.some((value) => !Number.isInteger(value) || value <= 0)) throw new PlaneaIAServiceError("INVALID_SCOPE", "El alcance institucional de PlaneaIA no es válido.");
  return true;
}
