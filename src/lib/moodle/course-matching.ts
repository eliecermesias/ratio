export type MoodleProgramCandidate = { id: number; sniesCode: string; uniqueRegistration: string | null };

function normalizeCode(value: string) { return value.normalize("NFKC").trim().toLocaleUpperCase("es").replace(/[^\p{L}\p{N}]/gu, ""); }

export function findUniqueProgramCodeMatch(remoteCode: string | null | undefined, programs: MoodleProgramCandidate[]) {
  if (!remoteCode?.trim()) return { status: "NONE" as const, programId: null };
  const candidateCode = normalizeCode(remoteCode);
  const matches = programs.filter((program) => [program.sniesCode, program.uniqueRegistration ?? ""].some((code) => code && normalizeCode(code) === candidateCode));
  if (matches.length === 1) return { status: "MATCH" as const, programId: matches[0]!.id };
  return matches.length > 1 ? { status: "AMBIGUOUS" as const, programId: null } : { status: "NONE" as const, programId: null };
}
