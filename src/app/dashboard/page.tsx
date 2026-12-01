import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { isSuperadmin } from "@/lib/catalog/access";

import { Dashboard } from "./dashboard";

export default async function DashboardPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/auth");
  }

  const [memberships, isAdmin] = await Promise.all([
    prisma.userInstitution.findMany({
      where: { userId: session.user.id, isActive: true, programs: { some: { isActive: true, program: { isEnabled: true, officialStatus: "ACTIVE" } } } },
      select: {
        institution: { select: { officialName: true, localNameOverride: true, sniesCode: true } },
        programs: { where: { isActive: true, program: { isEnabled: true, officialStatus: "ACTIVE" } }, select: { program: { select: { officialName: true, localNameOverride: true } } } },
      },
    }),
    isSuperadmin(session.user.id),
  ]);
  const academicInstitutions = memberships.map(membership => ({
    institutionName: membership.institution.localNameOverride ?? membership.institution.officialName,
    sniesCode: membership.institution.sniesCode,
    programs: membership.programs.map(link => link.program.localNameOverride ?? link.program.officialName),
  }));

  return (
    <Dashboard
      userName={session.user.name ?? session.user.email ?? "Docente"}
      onboardingPending={!academicInstitutions.length}
      isAdmin={isAdmin}
      academicInstitutions={academicInstitutions}
    />
  );
}
