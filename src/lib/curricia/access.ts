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
    institution: { select: { id: true, officialName: true, localNameOverride: true } },
    curricularConfiguration: { select: { periodCount: true, periodLabel: true, periodDurationWeeks: true, documentLabel: true } },
  } as const;
  const account = await prisma.user.findUnique({ where: { id: userId }, select: { accountMode: true, corporateInstitutionId: true } });
  const activeContext = await prisma.userActiveContext.findUnique({ where: { userId }, select: { activeInstitutionId: true } });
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
  return associations.sort((left, right) => {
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
