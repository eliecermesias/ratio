import type { Prisma } from "../../generated/prisma/client.ts";

export async function reviewInstitutionDomain(tx: Prisma.TransactionClient, input: { actorId: number; candidateId: number; decision: "APPROVE" | "REJECT" }) {
  const { actorId, candidateId, decision } = input;
  const candidate = await tx.institutionDomainCandidate.findUnique({ where: { id: candidateId }, include: { institution: { select: { officialStatus: true, isEnabled: true } } } });
  if (!candidate) throw new Error("CANDIDATE_NOT_FOUND");
  const currentBinding = await tx.institutionDomainBinding.findUnique({ where: { domain: candidate.domain } });
  if (decision === "APPROVE") {
    if (candidate.institution.officialStatus !== "ACTIVE" || !candidate.institution.isEnabled) throw new Error("INSTITUTION_INACTIVE");
    if (currentBinding && currentBinding.institutionId !== candidate.institutionId) throw new Error("DOMAIN_ALREADY_BOUND");
    const evidence = await tx.institutionDomainEvidence.findMany({ where: { institutionId: candidate.institutionId, domain: candidate.domain, isCurrent: true }, select: { id: true } });
    if (evidence.length === 0) throw new Error("DOMAIN_EVIDENCE_MISSING");
    if (!currentBinding) {
      await tx.institutionDomainBinding.create({ data: { institutionId: candidate.institutionId, domain: candidate.domain, evidenceIds: evidence.map((item) => String(item.id)), activatedById: actorId } });
    } else if (currentBinding.status !== "ACTIVE") {
      await tx.institutionDomainBinding.update({ where: { id: currentBinding.id }, data: { status: "ACTIVE", reviewRequiredAt: null, activatedById: actorId, activatedAt: new Date() } });
    }
  } else {
    await tx.institutionDomainCandidate.update({ where: { id: candidate.id }, data: { status: "EXCLUDED", reasonCodes: [...new Set([...candidate.reasonCodes, "SUPERADMIN_REJECTED"])], evaluatedAt: new Date() } });
  }
  await tx.auditEvent.create({ data: { actorId, institutionId: candidate.institutionId, action: decision === "APPROVE" ? "INSTITUTION_DOMAIN_APPROVED" : "INSTITUTION_DOMAIN_REJECTED", resourceType: "InstitutionDomainCandidate", resourceId: String(candidate.id), result: "SUCCESS", changes: { domain: candidate.domain, decision, bindingPreserved: Boolean(currentBinding?.status === "ACTIVE") } } });
}
