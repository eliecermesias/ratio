export const documentTransitions: Record<string, string[]> = { DRAFT: ["IN_REVIEW"], IN_REVIEW: ["DRAFT", "APPROVED"], APPROVED: ["CURRENT"], CURRENT: ["OBSOLETE"], OBSOLETE: ["ARCHIVED"], ARCHIVED: [] };

export function canTransitionDocument(from: string, to: string) {
  return documentTransitions[from]?.includes(to) ?? false;
}
