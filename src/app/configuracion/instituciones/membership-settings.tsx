"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { linkOwnInstitutionAction, selectOwnInstitutionContextAction, type SettingsActionResult } from "../actions";

const initialState: SettingsActionResult = { ok: false, code: "" };

function Feedback({ state }: { state: SettingsActionResult }) {
  const t = useTranslations("Institutions");
  if (state.ok) return <p role="status">{t("saved")}</p>;
  if (!state.code) return null;
  const messages: Record<string, "corporateReadOnlyError" | "institutionUnavailable" | "membershipRequired" | "saveFailed"> = {
    CORPORATE_INSTITUTION_READ_ONLY: "corporateReadOnlyError",
    INSTITUTION_NOT_AVAILABLE: "institutionUnavailable",
    INSTITUTION_MEMBERSHIP_REQUIRED: "membershipRequired",
  };
  return <p aria-live="polite" role="alert">{t(messages[state.code] ?? "saveFailed")}</p>;
}

export function MembershipSettings({ mode, memberships, activeInstitutionId, allowLink = true }: {
  mode: "INDIVIDUAL" | "CORPORATE";
  memberships: Array<{ id: number; institutionId: number; officialName: string; isActive: boolean; isArchived: boolean }>;
  activeInstitutionId?: number;
  allowLink?: boolean;
}) {
  const t = useTranslations("Institutions");
  const [linkState, linkAction, linkPending] = useActionState(linkOwnInstitutionAction, initialState);
  const [contextState, contextAction, contextPending] = useActionState(selectOwnInstitutionContextAction, initialState);
  return (
    <section className="institution-membership-settings">
      <h2>{t("title")}</h2>
      <p>{t("mode")}: {mode === "CORPORATE" ? t("corporate") : t("individual")}</p>
      {memberships.length ? <ul>{memberships.map((membership) => <li key={membership.id}>
        <strong>{membership.officialName}</strong> · {membership.isActive && !membership.isArchived ? t("active") : t("inactiveArchived")}
      </li>)}</ul> : <p>{t("noneLinked")}</p>}
      {memberships.some((membership) => membership.isActive && !membership.isArchived) ? <form action={contextAction} className="auth-fields">
        <label htmlFor="institution-context">{t("activeInstitution")}</label>
        <select defaultValue={activeInstitutionId ?? ""} id="institution-context" name="institutionId" required>
          {memberships.filter((membership) => membership.isActive && !membership.isArchived).map((membership) => <option key={membership.institutionId} value={membership.institutionId}>{membership.officialName}</option>)}
        </select>
        <button className="auth-submit" disabled={contextPending} type="submit">{t("useInstitution")}</button>
        <Feedback state={contextState} />
      </form> : null}
      {mode === "INDIVIDUAL" && allowLink ? <form action={linkAction} className="auth-fields">
        <label htmlFor="institution-snies">{t("linkBySnies")}</label>
        <input id="institution-snies" inputMode="numeric" maxLength={12} name="sniesCode" pattern="[0-9]{1,12}" required />
        <button className="auth-submit" disabled={linkPending} type="submit">{t("linkInstitution")}</button>
        <Feedback state={linkState} />
      </form> : mode === "CORPORATE" ? <p>{t("corporateReadOnly")}</p> : null}
    </section>
  );
}
