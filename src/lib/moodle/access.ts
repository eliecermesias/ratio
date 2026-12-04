export function canAccessMoodleInstitution(user: { accountMode?: string; corporateInstitutionId?: number | null; institutionMemberships?: Array<{ institutionId: number }>; corporateInstitution?: { isEnabled: boolean; officialStatus: string } | null } | null, institutionId: number) {
  const corporate = user?.accountMode === "CORPORATE" && user.corporateInstitutionId === institutionId && user.corporateInstitution?.isEnabled && user.corporateInstitution.officialStatus === "ACTIVE";
  return Boolean(corporate || user?.institutionMemberships?.some((membership) => membership.institutionId === institutionId));
}

export function canManageMoodleInstitution(isGlobalSuperadmin: boolean, membership: { canManageMoodle: boolean } | null | undefined) {
  return isGlobalSuperadmin || Boolean(membership?.canManageMoodle);
}
