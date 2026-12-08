import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { normalizeInstitutionDomain } from "@/lib/identity/institution-domains";
import { FederatedOnboardingForm } from "../onboarding-form";

export default async function FederatedOnboardingPage() {
  const session = await auth();
  const userId = session?.user?.id ? Number(session.user.id) : null;
  if (!userId) redirect("/auth");
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true, federatedOnboardingCompletedAt: true } });
  if (!user) redirect("/auth");
  if (user.federatedOnboardingCompletedAt) redirect("/seleccionar-ies");
  const domain = user.email ? normalizeInstitutionDomain(user.email) : null;
  const candidates = domain ? await prisma.institutionDomainCandidate.findMany({ where: { domain, status: "HIGH_CONFIDENCE" }, include: { institution: { select: { officialName: true, officialStatus: true, isEnabled: true } } }, take: 2 }) : [];
  const eligible = candidates.length === 1 && candidates[0]?.institution.officialStatus === "ACTIVE" && candidates[0].institution.isEnabled;

  return (
    <main className="auth-page">
      <section className="auth-form-panel">
        <h1>Configura tu cuenta</h1>
        <FederatedOnboardingForm corporateInstitutionName={eligible ? candidates[0]?.institution.officialName : undefined} />
      </section>
    </main>
  );
}
