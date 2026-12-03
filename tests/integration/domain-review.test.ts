import "dotenv/config";
import assert from "node:assert/strict";
import test from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client.ts";
import { reviewInstitutionDomain } from "../../src/lib/identity/domain-review.ts";

const connectionString = process.env.DATABASE_URL;
const prisma = connectionString ? new PrismaClient({ adapter: new PrismaPg({ connectionString }) }) : undefined;
const suffix = `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
const domain = `review-${suffix}.edu.co`;
const approvedDomain = `approved-${suffix}.edu.co`;

test("revisión superadmin aprueba sin reasignar y rechaza conservando binding activo", { skip: !prisma }, async (t) => {
  const db = prisma!;
  const actor = await db.user.create({ data: { email: `admin-${suffix}@example.test` } });
  const [institutionA, institutionB] = await Promise.all([0, 1].map((index) => db.institution.create({ data: {
    sniesCode: `${Date.now()}${index}`, officialName: `IES DOMINIO REVISIÓN ${index}`, normalizedName: `ies dominio revision ${index}`,
    campusType: "PRINCIPAL", sector: "PRIVADO", academicCharacter: "UNIVERSIDAD", legalNature: "Corporación", officialStatus: "ACTIVE",
    departmentName: "Bogotá D.C.", municipalityName: "Bogotá", sourceKind: "OFFICIAL_SYNC",
  } })));
  const conflictedCandidate = await db.institutionDomainCandidate.create({ data: { institutionId: institutionA.id, domain, status: "AMBIGUOUS", reasonCodes: ["DOMAIN_SHARED_BY_INSTITUTIONS"], evidenceCount: 1 } });
  const approvableCandidate = await db.institutionDomainCandidate.create({ data: { institutionId: institutionA.id, domain: approvedDomain, status: "MEDIUM_CONFIDENCE", reasonCodes: ["SINGLE_OFFICIAL_SOURCE"], evidenceCount: 1 } });
  await db.institutionDomainEvidence.createMany({ data: [
    { institutionId: institutionA.id, domain, kind: "OFFICIAL_WEBSITE", sourceId: "review-test", originalValue: `https://${domain}`, fingerprint: `conflict-${suffix}` },
    { institutionId: institutionA.id, domain: approvedDomain, kind: "OFFICIAL_WEBSITE", sourceId: "review-test", originalValue: `https://${approvedDomain}`, fingerprint: `approve-${suffix}` },
  ] });
  await db.institutionDomainBinding.create({ data: { institutionId: institutionB.id, domain, status: "ACTIVE", evidenceIds: [] } });
  t.after(async () => {
    await db.auditEvent.deleteMany({ where: { actorId: actor.id } });
    await db.institutionDomainBinding.deleteMany({ where: { domain: { in: [domain, approvedDomain] } } });
    await db.institutionDomainCandidate.deleteMany({ where: { institutionId: { in: [institutionA.id, institutionB.id] } } });
    await db.institutionDomainEvidence.deleteMany({ where: { institutionId: { in: [institutionA.id, institutionB.id] } } });
    await db.user.delete({ where: { id: actor.id } });
    await db.institution.deleteMany({ where: { id: { in: [institutionA.id, institutionB.id] } } });
    await db.$disconnect();
  });

  await assert.rejects(() => db.$transaction((tx) => reviewInstitutionDomain(tx, { actorId: actor.id, candidateId: conflictedCandidate.id, decision: "APPROVE" })), /DOMAIN_ALREADY_BOUND/);
  await db.$transaction((tx) => reviewInstitutionDomain(tx, { actorId: actor.id, candidateId: conflictedCandidate.id, decision: "REJECT" }));
  await db.$transaction((tx) => reviewInstitutionDomain(tx, { actorId: actor.id, candidateId: approvableCandidate.id, decision: "APPROVE" }));
  const [existingBinding, newBinding, rejected, auditCount] = await Promise.all([
    db.institutionDomainBinding.findUniqueOrThrow({ where: { domain } }),
    db.institutionDomainBinding.findUniqueOrThrow({ where: { domain: approvedDomain } }),
    db.institutionDomainCandidate.findUniqueOrThrow({ where: { id: conflictedCandidate.id } }),
    db.auditEvent.count({ where: { actorId: actor.id, action: { in: ["INSTITUTION_DOMAIN_APPROVED", "INSTITUTION_DOMAIN_REJECTED"] } } }),
  ]);
  assert.equal(existingBinding.institutionId, institutionB.id);
  assert.equal(existingBinding.status, "ACTIVE");
  assert.equal(newBinding.institutionId, institutionA.id);
  assert.equal(rejected.status, "EXCLUDED");
  assert.equal(auditCount, 2);
});
