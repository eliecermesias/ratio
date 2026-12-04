"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { addMoodleInstance, type MoodleActionState } from "./moodle-actions";

export function MoodleInstanceForm({ institutions }: { institutions: Array<{ id: number; officialName: string }> }) {
  const t = useTranslations("Moodle");
  const [state, action, pending] = useActionState(addMoodleInstance, {} satisfies MoodleActionState);
  return <form action={action} className="moodle-instance-form">
    <h3>{t("addPlatform")}</h3>
    <label>{t("institution")}<select name="institutionId" required defaultValue=""><option value="" disabled>{t("chooseInstitution")}</option>{institutions.map((institution) => <option key={institution.id} value={institution.id}>{institution.officialName}</option>)}</select></label>
    <label>{t("platformName")}<input name="name" maxLength={100} required /></label>
    <label>{t("platformUrl")}<input name="canonicalUrl" type="url" placeholder={t("urlExample")} required /></label>
    <label>{t("authenticationMethod")}<select name="authMode" defaultValue="LINK_ONLY"><option value="LINK_ONLY">{t("linkOnly")}</option><option value="WEB_SERVICE">{t("webService")}</option></select></label>
    <label>{t("academicLevel")}<select name="academicScope" defaultValue="SHARED"><option value="UNDERGRADUATE">{t("scopes.UNDERGRADUATE")}</option><option value="POSTGRADUATE">{t("scopes.POSTGRADUATE")}</option><option value="SHARED">{t("scopes.SHARED")}</option><option value="OTHER">{t("scopes.OTHER")}</option></select></label>
    <button className="settings-primary-button" disabled={pending} type="submit">{pending ? t("saving") : t("addPlatform")}</button>
    {state.error ? <p role="alert">{t(state.error as never)}</p> : null}{state.ok ? <p role="status">{t(state.ok as never)}</p> : null}
  </form>;
}
