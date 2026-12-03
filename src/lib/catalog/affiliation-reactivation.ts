type ProgramAssociation = {
  programId: number;
  isActive: boolean;
  disabledByInstitution: boolean;
};

export function programsToRestoreAfterInstitutionReactivation(
  associations: ProgramAssociation[],
): number[] {
  return associations
    .filter((association) => !association.isActive && association.disabledByInstitution)
    .map((association) => association.programId);
}
