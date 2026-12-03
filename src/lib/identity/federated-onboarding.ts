import { createHash } from "node:crypto";
import type { Prisma } from "../../generated/prisma/client.ts";

export async function completeCorporateFederatedOnboarding(tx: Prisma.TransactionClient, input: { userId: number; provider: "google" | "microsoft-entra-id"; domain: string }) {
  const { userId, provider, domain } = input;
  const candidates = await tx.institutionDomainCandidate.findMany({ where: { domain, status: "HIGH_CONFIDENCE" }, include: { institution: { select: { id: true, officialStatus: true, isEnabled: true } } }, take: 2 });
  if (candidates.length !== 1 || candidates[0]?.institution.officialStatus !== "ACTIVE" || !candidates[0].institution.isEnabled) throw new Error("CORPORATE_CANDIDATE_NOT_UNIQUE");
  const candidate = candidates[0];
  const otherMemberships = await tx.userInstitution.count({ where: { userId, institutionId: { not: candidate.institutionId } } });
  if (otherMemberships > 0) throw new Error("CORPORATE_EXISTING_CROSS_INSTITUTION_MEMBERSHIP");
  const evidence = await tx.institutionDomainEvidence.findMany({ where: { institutionId: candidate.institutionId, domain, isCurrent: true, kind: { in: ["OFFICIAL_WEBSITE", "OFFICIAL_CONTACT_EMAIL"] } }, select: { id: true, kind: true } });
  if (new Set(evidence.map((item) => item.kind)).size < 2) throw new Error("CORPORATE_EVIDENCE_INSUFFICIENT");
  const currentBinding = await tx.institutionDomainBinding.findUnique({ where: { domain } });
  if (currentBinding && (currentBinding.institutionId !== candidate.institutionId || currentBinding.status !== "ACTIVE")) throw new Error("CORPORATE_BINDING_REQUIRES_REVIEW");
  if (!currentBinding) await tx.institutionDomainBinding.create({ data: { institutionId: candidate.institutionId, domain, evidenceIds: evidence.map((item) => String(item.id)), activatedById: userId } });

  const fingerprint = createHash("sha256").update(`${provider}\0${userId}\0${domain}`).digest("hex");
  await tx.institutionDomainEvidence.upsert({
    where: { institutionId_domain_kind_fingerprint: { institutionId: candidate.institutionId, domain, kind: "VERIFIED_FEDERATED_LOGIN", fingerprint } },
    create: { institutionId: candidate.institutionId, domain, kind: "VERIFIED_FEDERATED_LOGIN", sourceId: provider, sourceVersion: "authjs-account", originalValue: domain, fingerprint },
    update: { isCurrent: true, observedAt: new Date() },
  });
  await tx.userInstitution.upsert({
    where: { userId_institutionId: { userId, institutionId: candidate.institutionId } },
    create: { userId, institutionId: candidate.institutionId, role: "DOCENTE", origin: "FEDERATED_INSTITUTION" },
    update: { role: "DOCENTE", origin: "FEDERATED_INSTITUTION", isActive: true, isArchived: false, endsAt: null },
  });
  await tx.userActiveContext.upsert({
    where: { userId },
    create: { userId, activeInstitutionId: candidate.institutionId },
    update: { activeInstitutionId: candidate.institutionId },
  });
  await tx.user.update({ where: { id: userId }, data: { accountMode: "CORPORATE", corporateInstitutionId: candidate.institutionId, federatedOnboardingCompletedAt: new Date() } });
  await tx.auditEvent.create({ data: { actorId: userId, institutionId: candidate.institutionId, action: "FEDERATED_CORPORATE_ONBOARDING", resourceType: "InstitutionDomainBinding", resourceId: domain, result: "SUCCESS", changes: { provider, institutionId: candidate.institutionId } } });
  return candidate.institutionId;
}
