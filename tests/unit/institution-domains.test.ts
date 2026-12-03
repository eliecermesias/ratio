import assert from "node:assert/strict";
import test from "node:test";
import { classifyDomainCandidates, makeDomainEvidence, normalizeInstitutionDomain } from "../../src/lib/identity/institution-domains.ts";
import { persistInstitutionDomainEvidence } from "../../src/lib/identity/domain-evidence-repository.ts";

test("normaliza URL, correo, subdominio e IDN y excluye dominios públicos", () => {
  assert.equal(normalizeInstitutionDomain("https://WWW.Campus.USBCali.edu.co/programas"), "usbcali.edu.co");
  assert.equal(normalizeInstitutionDomain("Docente@campus.usb.edu.co"), "usb.edu.co");
  assert.equal(normalizeInstitutionDomain("https://xn--mnich-kva.edu.co"), "xn--mnich-kva.edu.co");
  assert.equal(normalizeInstitutionDomain("user@gmail.com"), null);
  assert.equal(normalizeInstitutionDomain("not an email@@example.edu.co"), null);
  assert.equal(normalizeInstitutionDomain("https://127.0.0.1"), null);
});

test("solo fuentes oficiales independientes producen confianza alta y conflictos son ambiguos", () => {
  const official = [
    { institutionId: 1, domain: "uni.edu.co", kind: "OFFICIAL_WEBSITE" as const, sourceId: "men" },
    { institutionId: 1, domain: "uni.edu.co", kind: "OFFICIAL_CONTACT_EMAIL" as const, sourceId: "directorio-men" },
  ];
  assert.equal(classifyDomainCandidates(official)[0]?.status, "HIGH_CONFIDENCE");
  assert.equal(classifyDomainCandidates(official.map((item) => ({ ...item, sourceId: "same-source" })))[0]?.reasonCodes[0], "OFFICIAL_SOURCES_NOT_INDEPENDENT");
  assert.equal(classifyDomainCandidates([official[0]!])[0]?.status, "MEDIUM_CONFIDENCE");
  assert.equal(classifyDomainCandidates(official.map((item) => ({ ...item, institutionActive: false })))[0]?.status, "EXCLUDED");
  assert.equal(classifyDomainCandidates([...official, { ...official[0]!, institutionId: 2 }])[0]?.status, "AMBIGUOUS");
});

test("registra el valor original con huella estable y omite valores inválidos", () => {
  const args = { institutionId: 1, kind: "OFFICIAL_WEBSITE" as const, sourceId: "men", sourceVersion: "2026-1" };
  const first = makeDomainEvidence({ ...args, value: "https://www.uni.edu.co" });
  const second = makeDomainEvidence({ ...args, value: "https://www.uni.edu.co" });
  assert.ok(first);
  assert.equal(first.fingerprint, second?.fingerprint);
  assert.equal(first.originalValue, "https://www.uni.edu.co");
  assert.equal(makeDomainEvidence({ ...args, value: "someone@gmail.com" }), null);
});

test("la persistencia conserva bindings activos y el historial de evidencia", async () => {
  const evidence = new Map<string, unknown>();
  const candidates = new Map<string, unknown>();
  const activeBinding = { institutionId: 1, domain: "uni.edu.co", status: "ACTIVE" };
  let bindingWrites = 0;
  const tx = {
    institutionDomainEvidence: {
      upsert: async ({ where, create, update }: { where: { institutionId_domain_kind_fingerprint: { fingerprint: string } }; create: unknown; update: unknown }) => {
        const key = where.institutionId_domain_kind_fingerprint.fingerprint;
        const previous = evidence.get(key);
        evidence.set(key, previous ? { ...previous as object, ...update as object } : create);
      },
      findMany: async () => [...evidence.values()].map((row) => {
        const item = row as { institutionId: number; domain: string; kind: string; sourceId: string };
        return { institutionId: item.institutionId, domain: item.domain, kind: item.kind, sourceId: item.sourceId, institution: { isEnabled: true, officialStatus: "ACTIVE" } };
      }),
    },
    institutionDomainCandidate: {
      upsert: async ({ where, create, update }: { where: { institutionId_domain: { institutionId: number; domain: string } }; create: unknown; update: unknown }) => {
        const key = `${where.institutionId_domain.institutionId}:${where.institutionId_domain.domain}`;
        candidates.set(key, { ...candidates.get(key) as object, ...create as object, ...update as object });
      },
    },
    institutionDomainBinding: { findMany: async () => [{ ...activeBinding, id: 10 }], update: async () => { bindingWrites += 1; } },
  };
  const observation = (kind: "OFFICIAL_WEBSITE" | "OFFICIAL_CONTACT_EMAIL", fingerprint: string, sourceId: string) => ({
    institutionId: 1, domain: "uni.edu.co", kind, fingerprint, sourceId, originalValue: sourceId,
  });
  await persistInstitutionDomainEvidence(tx as never, [observation("OFFICIAL_WEBSITE", "web-1", "men")]);
  await persistInstitutionDomainEvidence(tx as never, [observation("OFFICIAL_CONTACT_EMAIL", "mail-1", "directory")]);
  assert.equal(evidence.size, 2);
  assert.equal((candidates.get("1:uni.edu.co") as { status: string }).status, "HIGH_CONFIDENCE");
  assert.deepEqual(activeBinding, { institutionId: 1, domain: "uni.edu.co", status: "ACTIVE" });
  assert.equal(bindingWrites, 0);
});
