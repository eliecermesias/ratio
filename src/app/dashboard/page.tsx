import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { isSuperadmin } from "@/lib/catalog/access";
import { getEffectiveInstitutionalPermissions } from "@/lib/institutional-authorization";

import { Dashboard } from "./dashboard";

export default async function DashboardPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/auth");
  }

  const activeContext = await prisma.userActiveContext.findUnique({ where: { userId: Number(session.user.id) }, select: { activeInstitutionId: true, activeInstitution: { select: { officialName: true, localNameOverride: true, municipalityName: true, sniesCode: true, isEnabled: true, officialStatus: true } } } });
  if (!activeContext || !activeContext.activeInstitution.isEnabled || activeContext.activeInstitution.officialStatus !== "ACTIVE") redirect("/seleccionar-ies");

  const [account, isAdmin, institutionalPermissions, activeProgramCount] = await Promise.all([
    prisma.user.findUnique({ where: { id: Number(session.user.id) }, select: { accountMode: true, corporateInstitutionId: true } }),
    isSuperadmin(Number(session.user.id)),
    getEffectiveInstitutionalPermissions(Number(session.user.id)),
    prisma.userProgram.count({
      where: {
        isActive: true,
        isArchived: false,
        disabledByInstitution: false,
        userInstitution: {
          userId: Number(session.user.id),
          institutionId: activeContext.activeInstitutionId,
          isActive: true,
          isArchived: false,
        },
        program: { isEnabled: true, officialStatus: "ACTIVE" },
      },
    }),
  ]);
  const memberships = await prisma.userInstitution.findMany({
      where: { userId: Number(session.user.id), isActive: true, ...(account?.accountMode === "CORPORATE" ? { institutionId: account.corporateInstitutionId ?? -1 } : { institutionId: activeContext.activeInstitutionId }), programs: { some: { isActive: true, program: { isEnabled: true, officialStatus: "ACTIVE" } } } },
      select: {
        institution: { select: { officialName: true, localNameOverride: true, municipalityName: true, sniesCode: true } },
        programs: { where: { isActive: true, program: { isEnabled: true, officialStatus: "ACTIVE" } }, select: { program: { select: { officialName: true, localNameOverride: true } } } },
      },
    });
  const academicInstitutions = memberships.map(membership => ({
    institutionName: `${membership.institution.localNameOverride ?? membership.institution.officialName} - ${membership.institution.municipalityName}`,
    sniesCode: membership.institution.sniesCode,
    programs: membership.programs.map(link => link.program.localNameOverride ?? link.program.officialName),
  }));

  return (
    <Dashboard
      userName={session.user.name ?? session.user.email ?? "Docente"}
      onboardingPending={!academicInstitutions.length}
      isAdmin={isAdmin}
      institutionalPermissions={[...institutionalPermissions]}
      academicInstitutions={academicInstitutions}
      activeInstitutionName={`${activeContext.activeInstitution.localNameOverride ?? activeContext.activeInstitution.officialName} - ${activeContext.activeInstitution.municipalityName}`}
      curriciaAvailable={isAdmin || activeProgramCount > 0 || institutionalPermissions.has("curricular.read") || institutionalPermissions.has("curricular.read_assigned")}
    />
  );
}
