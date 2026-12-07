import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/catalog/access";

export async function getCurriciaPrograms(userId: number) {
  const account = await prisma.user.findUnique({ where: { id: userId }, select: { accountMode: true, corporateInstitutionId: true } });
  return prisma.userProgram.findMany({
    where: {
      userInstitution: {
        userId,
        isActive: true,
        isArchived: false,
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
          id: true,
          institutionId: true,
          sniesCode: true,
          officialName: true,
          localNameOverride: true,
          institution: { select: { id: true, officialName: true, localNameOverride: true } },
          curricularConfiguration: { select: { periodCount: true, periodLabel: true, periodDurationWeeks: true, documentLabel: true } },
        },
      },
    },
    orderBy: { program: { officialName: "asc" } },
  });
}

export async function requireProgramScope(userId: number, programId: number) {
  const link = await prisma.userProgram.findFirst({
    where: {
      programId,
      userInstitution: { userId, isActive: true, isArchived: false },
      isActive: true,
      isArchived: false,
      disabledByInstitution: false,
      program: { isEnabled: true, officialStatus: "ACTIVE" },
    },
    select: { program: { select: { id: true, institutionId: true } } },
  });
  if (!link) throw new Error("El programa no pertenece a tu contexto institucional.");
  return link.program;
}

export async function requireCurriciaUser() {
  return requireUser();
}
