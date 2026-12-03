import type { Prisma } from "../../generated/prisma/client.ts";
import { classifyDomainCandidates, type DomainEvidenceInput, type DomainCandidateEvidence } from "./institution-domains.ts";

type EvidenceWrite = DomainEvidenceInput & { fingerprint: string };

/** Saves source observations and recalculates candidates without changing validated bindings. */
export async function persistInstitutionDomainEvidence(tx: Prisma.TransactionClient, observations: EvidenceWrite[], options: { reconcileSourceIds?: string[] } = {}) {
  const sourceIds = [...new Set(options.reconcileSourceIds ?? [])];
  const currentRows = sourceIds.length ? await tx.institutionDomainEvidence.findMany({
    where: { sourceId: { in: sourceIds }, isCurrent: true },
    select: { id: true, institutionId: true, domain: true, kind: true, fingerprint: true },
  }) : [];
  const observedKeys = new Set(observations.map((item) => `${item.institutionId}\0${item.domain}\0${item.kind}\0${item.fingerprint}`));
  const staleRows = currentRows.filter((item) => !observedKeys.has(`${item.institutionId}\0${item.domain}\0${item.kind}\0${item.fingerprint}`));
  if (staleRows.length) await tx.institutionDomainEvidence.updateMany({ where: { id: { in: staleRows.map((item) => item.id) } }, data: { isCurrent: false } });
  for (const observation of observations) {
    await tx.institutionDomainEvidence.upsert({
      where: { institutionId_domain_kind_fingerprint: {
        institutionId: observation.institutionId, domain: observation.domain,
        kind: observation.kind, fingerprint: observation.fingerprint,
      } },
      create: { ...observation },
      update: { sourceVersion: observation.sourceVersion, originalValue: observation.originalValue, isCurrent: true },
    });
  }

  const persisted = await tx.institutionDomainEvidence.findMany({
    where: { isCurrent: true }, select: { institutionId: true, domain: true, kind: true, sourceId: true, institution: { select: { isEnabled: true, officialStatus: true } } },
  });
  const candidateEvidence = persisted.map((item) => ({ ...item, institutionActive: item.institution.isEnabled && item.institution.officialStatus === "ACTIVE" })) as DomainCandidateEvidence[];
  const candidates = classifyDomainCandidates(candidateEvidence);
  const candidateKeys = new Set(candidates.map((candidate) => `${candidate.institutionId}\0${candidate.domain}`));
  for (const stale of staleRows) {
    if (candidateKeys.has(`${stale.institutionId}\0${stale.domain}`)) continue;
    await tx.institutionDomainCandidate.updateMany({
      where: { institutionId: stale.institutionId, domain: stale.domain, status: { not: "EXCLUDED" } },
      data: { status: "UNDER_REVIEW", reasonCodes: ["OFFICIAL_EVIDENCE_DISAPPEARED"], evaluatedAt: new Date() },
    });
  }
  for (const candidate of candidates) {
    await tx.institutionDomainCandidate.upsert({
      where: { institutionId_domain: { institutionId: candidate.institutionId, domain: candidate.domain } },
      create: candidate,
      update: { status: candidate.status, reasonCodes: candidate.reasonCodes, evidenceCount: candidate.evidenceCount, evaluatedAt: new Date() },
    });
  }
  const touchedDomains = sourceIds.length ? [...new Set([...observations.map((item) => item.domain), ...staleRows.map((item) => item.domain)])] : [];
  const bindings = touchedDomains.length ? await tx.institutionDomainBinding.findMany({ where: { domain: { in: touchedDomains }, status: "ACTIVE" } }) : [];
  const divergedBindings: Array<{ domain: string; institutionId: number }> = [];
  for (const binding of bindings) {
    const candidate = candidates.find((item) => item.domain === binding.domain && item.institutionId === binding.institutionId);
    const hasConflictingCandidate = candidates.some((item) => item.domain === binding.domain && item.institutionId !== binding.institutionId);
    if (candidate?.status === "HIGH_CONFIDENCE" && !hasConflictingCandidate) continue;
    await tx.institutionDomainBinding.update({ where: { id: binding.id }, data: { status: "REVIEW_REQUIRED", reviewRequiredAt: new Date() } });
    divergedBindings.push({ domain: binding.domain, institutionId: binding.institutionId });
  }
  return { candidates, divergedBindings };
}
