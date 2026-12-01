type ProgramAssociation = {
  programId: string;
  isActive: boolean;
  disabledByInstitution: boolean;
};

export function programsToRestoreAfterInstitutionReactivation(
  associations: ProgramAssociation[],
): string[] {
  return associations
    .filter((association) => !association.isActive && association.disabledByInstitution)
    .map((association) => association.programId);
}
