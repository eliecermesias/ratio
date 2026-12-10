import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/catalog/access";
import { requireInstitutionalProgramAction, type InstitutionalAction } from "@/lib/institutional-authorization";

export async function getCurriciaPrograms(userId: number) {
  const programSelect = {
    id: true,
    institutionId: true,
    sniesCode: true,
    officialName: true,
    localNameOverride: true,
    modality: true,
    institution: { select: { id: true, officialName: true, localNameOverride: true } },
    curricularConfiguration: { select: { periodCount: true, periodLabel: true, periodDurationWeeks: true, documentLabel: true } },
  } as const;
  const account = await prisma.user.findUnique({ where: { id: userId }, select: { accountMode: true, corporateInstitutionId: true } });
  const activeContext = await prisma.userActiveContext.findUnique({ where: { userId }, select: { activeInstitutionId: true } });
  const scopedAccess = activeContext ? await Promise.all([
    prisma.userSecurityProfileAssignment.findMany({
      where: { userId, institutionId: activeContext.activeInstitutionId, status: "ACTIVE", profile: { type: "INSTITUTIONAL", status: "ACTIVE" } },
      select: { scopeType: true, scopeId: true, profile: { select: { responsibilities: { where: { responsibility: { isActive: true } }, select: { responsibility: { select: { code: true } } } } } } },
    }),
    prisma.responsibilityAssignment.findMany({
      where: { userId, institutionId: activeContext.activeInstitutionId, status: "ACTIVE", responsibility: { isActive: true } },
      select: { scopeType: true, scopeId: true, responsibility: { select: { code: true } } },
    }),
  ]) : [[], []] as const;
  const scopedProgramIds = new Set<number>();
  const scopedFacultyIds = new Set<number>();
  let institutionWide = false;
  const addScope = (scopeType: string | null, scopeId: number | null, codes: string[]) => {
    if (codes.includes("RECTOR") || codes.includes("VICERRECTOR_ACADEMICO")) institutionWide = true;
    if (codes.includes("DIRECTOR_PROGRAMA") && scopeType === "PROGRAM" && scopeId) scopedProgramIds.add(scopeId);
    if (codes.includes("DECANO") && scopeType === "FACULTY" && scopeId) scopedFacultyIds.add(scopeId);
  };
  for (const assignment of scopedAccess[0]) addScope(assignment.scopeType, assignment.scopeId, assignment.profile.responsibilities.map((item) => item.responsibility.code));
  for (const assignment of scopedAccess[1]) addScope(assignment.scopeType, assignment.scopeId, [assignment.responsibility.code]);
  if (institutionWide && activeContext) {
    const programs = await prisma.academicProgramCatalogEntry.findMany({
      where: {
        institutionId: activeContext.activeInstitutionId,
        isEnabled: true,
        officialStatus: "ACTIVE",
      },
      select: programSelect,
    });
    return programs.sort((left, right) => (left.localNameOverride ?? left.officialName).localeCompare(right.localNameOverride ?? right.officialName, "es", { sensitivity: "base" })).map((program) => ({ program }));
  }
  const associations = await prisma.userProgram.findMany({
    where: {
      userInstitution: {
        userId,
        isActive: true,
        isArchived: false,
        ...(activeContext ? { institutionId: activeContext.activeInstitutionId } : { institutionId: -1 }),
        ...(account?.accountMode === "CORPORATE" ? { institutionId: account.corporateInstitutionId ?? -1 } : {}),
      },
      isActive: true,
      isArchived: false,
      disabledByInstitution: false,
      program: { isEnabled: true, officialStatus: "ACTIVE" },
    },
    select: {
      program: {
        select: {
          ...programSelect,
        },
      },
    },
  });
  const scopedPrograms = activeContext && (scopedProgramIds.size || scopedFacultyIds.size)
    ? await prisma.academicProgramCatalogEntry.findMany({
      where: {
        institutionId: activeContext.activeInstitutionId,
        isEnabled: true,
        officialStatus: "ACTIVE",
        OR: [
          ...(scopedProgramIds.size ? [{ id: { in: [...scopedProgramIds] } }] : []),
          ...(scopedFacultyIds.size ? [{ facultyId: { in: [...scopedFacultyIds] } }] : []),
        ],
      },
      select: programSelect,
    })
    : [];
  const combined = new Map<number, { program: (typeof associations[number]["program"]) }>();
  for (const association of associations) combined.set(association.program.id, association);
  for (const program of scopedPrograms) combined.set(program.id, { program });
  return [...combined.values()].sort((left, right) => {
    const institutionOrder = (left.program.institution.localNameOverride ?? left.program.institution.officialName).localeCompare(right.program.institution.localNameOverride ?? right.program.institution.officialName, "es", { sensitivity: "base" });
    if (institutionOrder !== 0) return institutionOrder;
    return (left.program.localNameOverride ?? left.program.officialName).localeCompare(right.program.localNameOverride ?? right.program.officialName, "es", { sensitivity: "base" });
  });
}

export async function requireProgramScope(userId: number, programId: number, action: InstitutionalAction = "curricular.read_assigned", courseId?: number) {
  return requireInstitutionalProgramAction(userId, programId, action, courseId);
}

export async function requireCurriciaUser() {
  return requireUser();
}
