import { createHash } from "node:crypto";
import { domainToASCII } from "node:url";
import { parse } from "tldts";

export type DomainEvidenceInput = {
  institutionId: number;
  domain: string;
  kind: "OFFICIAL_WEBSITE" | "OFFICIAL_CONTACT_EMAIL" | "VERIFIED_FEDERATED_LOGIN" | "MANUAL_REVIEW";
  sourceId: string;
  sourceVersion?: string;
  originalValue: string;
};

export type DomainCandidateEvidence = Pick<DomainEvidenceInput, "institutionId" | "domain" | "kind" | "sourceId"> & { institutionActive?: boolean };
export type DomainCandidateResult = {
  institutionId: number;
  domain: string;
  status: "HIGH_CONFIDENCE" | "MEDIUM_CONFIDENCE" | "AMBIGUOUS" | "EXCLUDED";
  reasonCodes: string[];
  evidenceCount: number;
};

const publicDomains = new Set([
  "gmail.com", "googlemail.com", "outlook.com", "hotmail.com", "live.com", "msn.com",
  "yahoo.com", "yahoo.com.co", "icloud.com", "me.com", "aol.com", "proton.me",
  "protonmail.com", "gmx.com", "mail.com", "yandex.com", "zoho.com", "qq.com",
  "163.com", "126.com", "tempmail.com", "mailinator.com", "10minutemail.com",
]);

function registrableDomain(host: string): string | null {
  const ascii = domainToASCII(host.toLocaleLowerCase("en-US").replace(/^\.+|\.+$/g, ""));
  if (!ascii || ascii.includes("..")) return null;
  const parsed = parse(ascii, { allowPrivateDomains: false });
  return parsed.isIp || parsed.isSpecialUse || !parsed.domain ? null : parsed.domain;
}

export function normalizeInstitutionDomain(value: string): string | null {
  const candidate = value.trim();
  if (!candidate) return null;

  let host: string;
  if (candidate.includes("@")) {
    const parts = candidate.split("@");
    if (parts.length !== 2 || !parts[0]?.trim() || !parts[1]?.trim()) return null;
    host = parts[1].trim();
  } else {
    try {
      const withScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(candidate) ? candidate : `https://${candidate}`;
      const url = new URL(withScheme);
      if (url.username || url.password) return null;
      host = url.hostname;
    } catch {
      return null;
    }
  }

  const domain = registrableDomain(host);
  return domain && !publicDomains.has(domain) ? domain : null;
}

export function makeDomainEvidence(input: Omit<DomainEvidenceInput, "domain" | "originalValue"> & { value: string }) {
  const domain = normalizeInstitutionDomain(input.value);
  if (!domain) return null;
  return {
    institutionId: input.institutionId,
    domain,
    kind: input.kind,
    sourceId: input.sourceId,
    sourceVersion: input.sourceVersion,
    originalValue: input.value,
    fingerprint: createHash("sha256").update(`${input.kind}\0${input.sourceId}\0${domain}\0${input.value}`).digest("hex"),
  };
}

export function collectOfficialDomainEvidence(input: {
  institutions: Array<{ id: number; sniesCode: string; websiteUrl?: string }>;
  contactEmails?: Array<{ institutionSniesCode: string; email: string; sourceId: string; sourceVersion?: string }>;
  sourceId: string;
  sourceVersion?: string;
}): Array<DomainEvidenceInput & { fingerprint: string }> {
  const bySnies = new Map(input.institutions.map((institution) => [institution.sniesCode, institution]));
  const result: Array<DomainEvidenceInput & { fingerprint: string }> = [];
  for (const institution of input.institutions) {
    if (!institution.websiteUrl) continue;
    const evidence = makeDomainEvidence({ institutionId: institution.id, kind: "OFFICIAL_WEBSITE", sourceId: input.sourceId, sourceVersion: input.sourceVersion, value: institution.websiteUrl });
    if (evidence) result.push(evidence);
  }
  for (const contact of input.contactEmails ?? []) {
    const institution = bySnies.get(contact.institutionSniesCode);
    if (!institution) continue;
    const evidence = makeDomainEvidence({ institutionId: institution.id, kind: "OFFICIAL_CONTACT_EMAIL", sourceId: contact.sourceId, sourceVersion: contact.sourceVersion, value: contact.email });
    if (evidence) result.push(evidence);
  }
  return result;
}

export function classifyDomainCandidates(evidence: DomainCandidateEvidence[]): DomainCandidateResult[] {
  const grouped = new Map<string, DomainCandidateEvidence[]>();
  for (const item of evidence) {
    const key = `${item.institutionId}\0${item.domain}`;
    grouped.set(key, [...(grouped.get(key) ?? []), item]);
  }

  const institutionsByDomain = new Map<string, Set<number>>();
  for (const item of evidence) {
    if (item.institutionActive === false) continue;
    const institutions = institutionsByDomain.get(item.domain) ?? new Set<number>();
    institutions.add(item.institutionId);
    institutionsByDomain.set(item.domain, institutions);
  }

  return [...grouped].map(([key, items]) => {
    const [institutionKey, domain] = key.split("\0") as [string, string];
    const institutionId = Number(institutionKey);
    const officialKinds = new Set(items.filter((item) => item.kind === "OFFICIAL_WEBSITE" || item.kind === "OFFICIAL_CONTACT_EMAIL").map((item) => item.kind));
    const reasons: string[] = [];
    let status: DomainCandidateResult["status"];
    if (items.every((item) => item.institutionActive === false)) {
      status = "EXCLUDED";
      reasons.push("INSTITUTION_INACTIVE");
    } else if ((institutionsByDomain.get(domain)?.size ?? 0) > 1) {
      status = "AMBIGUOUS";
      reasons.push("DOMAIN_SHARED_BY_INSTITUTIONS");
    } else if (officialKinds.has("OFFICIAL_WEBSITE") && officialKinds.has("OFFICIAL_CONTACT_EMAIL") && new Set(items.filter((item) => item.kind === "OFFICIAL_WEBSITE" || item.kind === "OFFICIAL_CONTACT_EMAIL").map((item) => item.sourceId)).size >= 2) {
      status = "HIGH_CONFIDENCE";
      reasons.push("INDEPENDENT_OFFICIAL_SOURCES_AGREE");
    } else if (officialKinds.size > 1) {
      status = "MEDIUM_CONFIDENCE";
      reasons.push("OFFICIAL_SOURCES_NOT_INDEPENDENT");
    } else if (items.some((item) => item.kind === "OFFICIAL_WEBSITE" || item.kind === "OFFICIAL_CONTACT_EMAIL")) {
      status = "MEDIUM_CONFIDENCE";
      reasons.push("SINGLE_OFFICIAL_SOURCE");
    } else {
      status = "MEDIUM_CONFIDENCE";
      reasons.push("NON_OFFICIAL_EVIDENCE_ONLY");
    }
    return { institutionId, domain, status, reasonCodes: reasons, evidenceCount: items.length };
  });
}
