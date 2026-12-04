"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { connectMoodleWebService, type MoodleActionState } from "./moodle-actions";

export function MoodleConnectForm({ institutionId, instanceId }: { institutionId: number; instanceId: number }) {
  const t = useTranslations("Moodle");
  const [state, action, pending] = useActionState(connectMoodleWebService, {} satisfies MoodleActionState);
  return <form action={action} className="moodle-connect-form">
    <input type="hidden" name="institutionId" value={institutionId} />
    <input type="hidden" name="instanceId" value={instanceId} />
    <label>{t("webServiceToken")}<input name="token" type="password" autoComplete="off" minLength={8} maxLength={2048} required /></label>
    <button className="settings-primary-button" disabled={pending} type="submit">{pending ? t("verifying") : t("connect")}</button>
    {state.error ? <p role="alert">{t(state.error as never)}</p> : null}{state.ok ? <p role="status">{t(state.ok as never)}</p> : null}
  </form>;
}
