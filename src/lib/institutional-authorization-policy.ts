export type ScopeInput = {
  institutionId: number;
  programId?: number;
  courseId?: number;
  documentId?: number;
};

export function isWithinDates(startsAt: Date, endsAt: Date | null, now: Date) {
  return startsAt <= now && (endsAt === null || endsAt >= now);
}

export function scopeMatches(scopeType: string, scopeId: number | null, resource: ScopeInput) {
  if (scopeType === "INSTITUTION") return true;
  if (scopeType === "PROGRAM") return scopeId !== null && scopeId === resource.programId;
  if (scopeType === "COURSE") return scopeId !== null && scopeId === resource.courseId;
  if (scopeType === "DOCUMENT") return scopeId !== null && scopeId === resource.documentId;
  return false;
}
