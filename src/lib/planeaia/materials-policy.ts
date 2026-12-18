export type PlaneaIAMaterialCandidate = {
  title: string;
  materialType: string;
  sourceUrl?: string | null;
  sourceIdentifier?: string | null;
  provenance?: string | null;
  license?: string | null;
  relevanceReason: string;
  provider: string;
  metadata?: Record<string, unknown>;
};

export function normalizePlaneaIAMaterialCandidate(candidate: PlaneaIAMaterialCandidate) {
  const verifiable = Boolean(candidate.title.trim() && candidate.relevanceReason.trim() && (candidate.sourceUrl?.trim() || candidate.sourceIdentifier?.trim()) && candidate.provenance?.trim() && candidate.license?.trim());
  return { ...candidate, title: candidate.title.trim(), materialType: candidate.materialType.trim() || "Material", provenance: candidate.provenance?.trim() || "Procedencia no informada", relevanceReason: candidate.relevanceReason.trim(), sourceUrl: candidate.sourceUrl?.trim() || null, sourceIdentifier: candidate.sourceIdentifier?.trim() || null, license: candidate.license?.trim() || null, verificationStatus: verifiable ? "VERIFIED" as const : "UNVERIFIED" as const, metadata: candidate.metadata ?? {} };
}

export function withTimeout<T>(promise: Promise<T>, timeoutMs: number, onTimeout: () => void) {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => { onTimeout(); reject(new Error("MATERIAL_SOURCE_TIMEOUT")); }, timeoutMs);
    promise.then((value) => { clearTimeout(timer); resolve(value); }, (error: unknown) => { clearTimeout(timer); reject(error); });
  });
}
