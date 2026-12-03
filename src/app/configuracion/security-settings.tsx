"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { changeLocalPassword, type SecurityActionState } from "./security-actions";
import { confirmTotpAction, disableTotpAction, startTotpAction, type MfaActionState } from "./mfa-actions";

export function SecuritySettings({ methods, hasLocalPassword, mfaEnabled }: { methods: string[]; hasLocalPassword: boolean; mfaEnabled: boolean }) {
  const t = useTranslations("Security");
  const [passwordState, passwordAction, passwordPending] = useActionState<SecurityActionState, FormData>(changeLocalPassword, {});
  const [enrollment, enrollAction, enrollPending] = useActionState<MfaActionState, FormData>(startTotpAction, {});
  const [confirmation, confirmAction, confirmPending] = useActionState<MfaActionState, FormData>(confirmTotpAction, {});
  const [disable, disableAction, disablePending] = useActionState<MfaActionState, FormData>(disableTotpAction, {});
  const methodLabel = (method: string) => t((method === "local" ? "localPasswordMethod" : method === "google" ? "googleSignIn" : method === "microsoft-entra-id" ? "microsoftSignIn" : method === "github" ? "githubSignIn" : "otherSignIn") as never);
  return <div className="settings-security-content">
    <section className="settings-panel"><h2>{t("methods")}</h2><div className="security-method-list">{methods.map((method) => <span key={method}>{methodLabel(method)}</span>)}</div></section>
    <section className="settings-panel"><h2>{t("localPassword")}</h2>{hasLocalPassword ? <form action={passwordAction} className="personal-settings-form">
      <label>{t("currentPassword")}<input name="currentPassword" type="password" autoComplete="current-password" required /></label>
      <label>{t("newPassword")}<input name="newPassword" type="password" autoComplete="new-password" minLength={12} maxLength={128} required /></label>
      {passwordState.error ? <p role="alert">{t(passwordState.error as never)}</p> : null}{passwordState.ok ? <p role="status">{t(passwordState.ok as never)}</p> : null}
      <button className="settings-primary-button" type="submit" disabled={passwordPending}>{t("changePassword")}</button>
    </form> : <p>{t("federatedOnly")}</p>}</section>
    <section className="settings-panel"><h2>{t("mfaTitle")}</h2><p>{mfaEnabled ? t("mfaStatusOn") : t("mfaStatusOff")}</p>
      {!mfaEnabled ? <form action={enrollAction}><button className="settings-primary-button" type="submit" disabled={enrollPending}>{t("startMfaSetup")}</button></form> : null}
      {enrollment.secret ? <div><p>{t("mfaSetupInstructions")}</p><code>{enrollment.secret}</code><details><summary>{t("showProvisioningUri")}</summary><code>{enrollment.provisioningUri}</code></details>
        <form action={confirmAction} className="personal-settings-form"><label>{t("mfaCode")}<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} required /></label><button className="settings-primary-button" type="submit" disabled={confirmPending}>{t("confirmMfa")}</button></form></div> : null}
      {confirmation.error ? <p role="alert">{t(confirmation.error as never)}</p> : null}
      {confirmation.recoveryCodes?.length ? <div role="status"><p>{t("saveRecoveryCodes")}</p><ul>{confirmation.recoveryCodes.map((code) => <li key={code}><code>{code}</code></li>)}</ul></div> : null}
      {mfaEnabled ? <form action={disableAction} className="personal-settings-form"><label>{t("mfaCode")}<input name="code" autoComplete="one-time-code" required /></label><button className="settings-secondary-button" type="submit" disabled={disablePending}>{t("disableMfa")}</button></form> : null}
      {enrollment.error ? <p role="alert">{t(enrollment.error as never)}</p> : null}{disable.error ? <p role="alert">{t(disable.error as never)}</p> : null}{disable.ok ? <p role="status">{t(disable.ok as never)}</p> : null}
    </section>
  </div>;
}
