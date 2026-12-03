import "dotenv/config";
import assert from "node:assert/strict";
import test from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client.ts";
import { completeCorporateFederatedOnboarding } from "../../src/lib/identity/federated-onboarding.ts";

const connectionString = process.env.DATABASE_URL;
const prisma = connectionString ? new PrismaClient({ adapter: new PrismaPg({ connectionString }) }) : undefined;
const suffix = `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
const domain = `ratio-test-${suffix}.edu.co`;
const email = `docente@${domain}`;
const codes = [`97${Date.now()}`, `98${Date.now()}`];

async function createInstitution(index: number) {
  return prisma!.institution.create({ data: {
    sniesCode: codes[index]!, officialName: `IES FEDERADA DE PRUEBA ${index}`, normalizedName: `ies federada de prueba ${index}`,
    campusType: "PRINCIPAL", sector: "PRIVADO", academicCharacter: "UNIVERSIDAD", legalNature: "Corporación",
    officialStatus: "ACTIVE", departmentName: "Bogotá D.C.", municipalityName: "Bogotá", sourceKind: "OFFICIAL_SYNC",
  } });
}

test("el alta corporativa activa una coincidencia única y crea solo membresía docente", { skip: !prisma }, async (t) => {
  const db = prisma!;
  const user = await db.user.create({ data: { email, accountMode: "INDIVIDUAL" } });
  const institution = await createInstitution(0);
  const evidence = await Promise.all([
    db.institutionDomainEvidence.create({ data: { institutionId: institution.id, domain, kind: "OFFICIAL_WEBSITE", sourceId: "men-site-fixture", originalValue: `https://${domain}`, fingerprint: `web-${suffix}` } }),
    db.institutionDomainEvidence.create({ data: { institutionId: institution.id, domain, kind: "OFFICIAL_CONTACT_EMAIL", sourceId: "men-email-fixture", originalValue: email, fingerprint: `email-${suffix}` } }),
  ]);
  await db.institutionDomainCandidate.create({ data: { institutionId: institution.id, domain, status: "HIGH_CONFIDENCE", reasonCodes: ["INDEPENDENT_OFFICIAL_SOURCES_AGREE"], evidenceCount: 2 } });
  t.after(async () => {
    await db.auditEvent.deleteMany({ where: { actorId: user.id } });
    await db.userInstitution.deleteMany({ where: { userId: user.id } });
    await db.user.delete({ where: { id: user.id } });
    await db.institutionDomainBinding.deleteMany({ where: { domain } });
    await db.institutionDomainCandidate.deleteMany({ where: { institutionId: { in: [institution.id] } } });
    await db.institutionDomainEvidence.deleteMany({ where: { institutionId: institution.id } });
    await db.institution.delete({ where: { id: institution.id } });
    await db.$disconnect();
  });

  await db.$transaction((tx) => completeCorporateFederatedOnboarding(tx, { userId: user.id, provider: "google", domain }), { isolationLevel: "Serializable" });
  await db.$transaction((tx) => completeCorporateFederatedOnboarding(tx, { userId: user.id, provider: "google", domain }), { isolationLevel: "Serializable" });
  const [savedUser, membership, binding, loginEvidence] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id: user.id } }),
    db.userInstitution.findUniqueOrThrow({ where: { userId_institutionId: { userId: user.id, institutionId: institution.id } } }),
    db.institutionDomainBinding.findUniqueOrThrow({ where: { domain } }),
    db.institutionDomainEvidence.findFirstOrThrow({ where: { institutionId: institution.id, kind: "VERIFIED_FEDERATED_LOGIN" } }),
  ]);
  assert.equal(savedUser.accountMode, "CORPORATE");
  assert.equal(savedUser.corporateInstitutionId, institution.id);
  assert.equal(membership.role, "DOCENTE");
  assert.equal(membership.origin, "FEDERATED_INSTITUTION");
  assert.equal(binding.evidenceIds.length, evidence.length);
  assert.equal(await db.institutionDomainBinding.count({ where: { domain } }), 1);
  assert.equal(await db.userInstitution.count({ where: { userId: user.id } }), 1);
  assert.equal(loginEvidence.sourceId, "google");
  assert.equal(await db.userGlobalRole.count({ where: { userId: user.id } }), 0);
});

test("rechaza dominio ambiguo sin asignar usuario ni binding", { skip: !prisma }, async (t) => {
  const db = prisma!;
  const user = await db.user.create({ data: { email: `ambiguo@${domain}` } });
  const first = await createInstitution(0);
  const second = await createInstitution(1);
  for (const institution of [first, second]) {
    await db.institutionDomainEvidence.create({ data: { institutionId: institution.id, domain, kind: "OFFICIAL_WEBSITE", sourceId: `men-${institution.id}`, originalValue: `https://${domain}`, fingerprint: `web-${institution.id}` } });
    await db.institutionDomainEvidence.create({ data: { institutionId: institution.id, domain, kind: "OFFICIAL_CONTACT_EMAIL", sourceId: `directory-${institution.id}`, originalValue: email, fingerprint: `email-${institution.id}` } });
    await db.institutionDomainCandidate.create({ data: { institutionId: institution.id, domain, status: "HIGH_CONFIDENCE", reasonCodes: ["INDEPENDENT_OFFICIAL_SOURCES_AGREE"], evidenceCount: 2 } });
  }
  t.after(async () => {
    await db.auditEvent.deleteMany({ where: { actorId: user.id } });
    await db.userInstitution.deleteMany({ where: { userId: user.id } });
    await db.user.delete({ where: { id: user.id } });
    await db.institutionDomainBinding.deleteMany({ where: { domain } });
    await db.institutionDomainCandidate.deleteMany({ where: { institutionId: { in: [first.id, second.id] } } });
    await db.institutionDomainEvidence.deleteMany({ where: { institutionId: { in: [first.id, second.id] } } });
    await db.institution.deleteMany({ where: { id: { in: [first.id, second.id] } } });
    await db.$disconnect();
  });

  await assert.rejects(
    () => db.$transaction((tx) => completeCorporateFederatedOnboarding(tx, { userId: user.id, provider: "microsoft-entra-id", domain }), { isolationLevel: "Serializable" }),
    /CORPORATE_CANDIDATE_NOT_UNIQUE/,
  );
  const unchanged = await db.user.findUniqueOrThrow({ where: { id: user.id } });
  assert.equal(unchanged.accountMode, "INDIVIDUAL");
  assert.equal(unchanged.corporateInstitutionId, null);
  assert.equal(await db.userInstitution.count({ where: { userId: user.id } }), 0);
  assert.equal(await db.institutionDomainBinding.count({ where: { domain } }), 0);
});
