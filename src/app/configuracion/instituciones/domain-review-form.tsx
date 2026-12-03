"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { reviewInstitutionDomainAction, type DomainReviewState } from "./domain-review-actions";

const initialState: DomainReviewState = {};

export function DomainReviewForm({ candidateId }: { candidateId: number }) {
  const t = useTranslations("DomainReview");
  const [state, action, pending] = useActionState(reviewInstitutionDomainAction, initialState);
  return (
    <form action={action} className="domain-review-actions">
      <input name="candidateId" type="hidden" value={candidateId} />
      <button disabled={pending} name="decision" type="submit" value="APPROVE">{t("approve")}</button>
      <button disabled={pending} name="decision" type="submit" value="REJECT">{t("reject")}</button>
      {state.error ? <p aria-live="polite" role="alert">{t(state.error as never)}</p> : state.ok ? <p role="status">{t("saved")}</p> : null}
    </form>
  );
}
