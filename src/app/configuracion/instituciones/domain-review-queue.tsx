import { prisma } from "@/lib/prisma";
import { DomainReviewForm } from "./domain-review-form";
import { getTranslations } from "next-intl/server";

export async function DomainReviewQueue() {
  const t = await getTranslations("DomainReview");
  const candidates = await prisma.institutionDomainCandidate.findMany({
    where: { status: { in: ["MEDIUM_CONFIDENCE", "AMBIGUOUS", "UNDER_REVIEW", "HIGH_CONFIDENCE"] } },
    include: { institution: { select: { officialName: true } } },
    orderBy: { evaluatedAt: "desc" }, take: 100,
  });
  const bindings = await prisma.institutionDomainBinding.findMany({ select: { domain: true, institutionId: true, status: true, institution: { select: { officialName: true } } } });
  const bindingByDomain = new Map(bindings.map((binding) => [binding.domain, binding]));
  const reviewable = candidates.filter((candidate) => {
    const binding = bindingByDomain.get(candidate.domain);
    return candidate.status !== "HIGH_CONFIDENCE" || Boolean(binding && (binding.status !== "ACTIVE" || binding.institutionId !== candidate.institutionId));
  });
  return (
    <section className="domain-review-panel">
      <h2>{t("title")}</h2>
      <p>{t("description")}</p>
      {reviewable.length ? <ul>
        {reviewable.map((candidate) => {
          const binding = bindingByDomain.get(candidate.domain);
          return <li key={candidate.id}>
            <h3>{candidate.domain}</h3>
            <p>{candidate.institution.officialName} · {t(`candidateStatuses.${candidate.status}` as never)} · {t("evidenceCount", { count: candidate.evidenceCount })}</p>
            {binding ? <p>{t("binding", { institution: binding.institution.officialName, status: t(`bindingStatuses.${binding.status}` as never) })}</p> : null}
            <p>{t("reasonLabel")}: {candidate.reasonCodes.map((reason) => {
              const key = `reasons.${reason}` as never;
              return t.has(key) ? t(key) : t("unknownReason", { code: reason });
            }).join(", ")}</p>
            <DomainReviewForm candidateId={candidate.id} />
          </li>;
        })}
      </ul> : <p>{t("empty")}</p>}
    </section>
  );
}
