export function shouldArchiveAffiliation(
  institutionHasData: boolean,
  programData: Iterable<boolean>,
): boolean {
  if (institutionHasData) return true;
  for (const hasData of programData) if (hasData) return true;
  return false;
}
