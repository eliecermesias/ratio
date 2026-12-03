"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import Swal from "sweetalert2";
import {
  updateNotificationsAction,
  updateProfileAction,
  updateAccessibilityPreference,
  type SettingsActionResult,
} from "./actions";

const initialState: SettingsActionResult = { ok: false, code: "" };

function SaveState({ state }: { state: SettingsActionResult }) {
  const t = useTranslations("PersonalSettings");
  if (state.ok) return <p role="status">{t("saved")}</p>;
  if (state.code) return <p role="alert">{["PROFILE_NAME_INVALID", "USER_NOT_FOUND", "PROFILE_PHONE_INVALID", "PROFILE_CVLAC_INVALID", "PROFILE_PROFESSION_INVALID", "PROFILE_AREAS_INVALID"].includes(state.code) ? t(state.code as never) : t("saveFailed")}</p>;
  return null;
}

type ProfileData = { name: string; email: string; emailVerified: boolean; accountMode: "INDIVIDUAL" | "CORPORATE"; createdAt: string; signInMethods: string[]; institutions: string[]; phone: string; cvlacUrl: string; profession: string; knowledgeAreas: string[]; availableKnowledgeAreas: string[] };

export function ProfileSettings({ profile }: { profile: ProfileData }) {
  const t = useTranslations("PersonalSettings");
  const locale = useLocale();
  const [state, action, pending] = useActionState(updateProfileAction, initialState);
  useEffect(() => {
    if (state.ok) {
      void Swal.fire({
        icon: "success",
        title: t("profileSavedTitle"),
        text: t("saved"),
        confirmButtonText: t("closeNotice"),
      });
      return;
    }
    if (!state.code) return;
    const translatedError = ["PROFILE_NAME_INVALID", "USER_NOT_FOUND", "PROFILE_PHONE_INVALID", "PROFILE_CVLAC_INVALID", "PROFILE_PROFESSION_INVALID", "PROFILE_AREAS_INVALID"].includes(state.code)
      ? t(state.code as never)
      : t("saveFailed");
    void Swal.fire({
      icon: "error",
      title: t("profileSaveErrorTitle"),
      text: translatedError,
      confirmButtonText: t("closeNotice"),
    });
  }, [state, t]);
  return <section className="settings-panel personal-settings-panel"><h2>{t("profileTitle")}</h2>
    <form action={action} className="personal-settings-form profile-edit-form">
      <label>{t("name")}<input name="name" defaultValue={profile.name} minLength={2} maxLength={80} required /></label>
      <label>{t("phone")}<input name="phone" type="tel" autoComplete="tel" defaultValue={profile.phone} maxLength={30} placeholder={t("phonePlaceholder")} /></label>
      <label>{t("profession")}<input name="profession" defaultValue={profile.profession} maxLength={120} placeholder={t("professionPlaceholder")} /></label>
      <label>{t("cvlac")}<input name="cvlacUrl" type="url" defaultValue={profile.cvlacUrl} maxLength={500} placeholder="https://scienti.minciencias.gov.co/cvlac/" /></label>
      <fieldset className="profile-knowledge-areas"><legend>{t("knowledgeAreas")}</legend>
        {profile.availableKnowledgeAreas.length ? profile.availableKnowledgeAreas.map((area) => <label className="settings-check-row" key={area}><input type="checkbox" name="knowledgeAreas" value={area} defaultChecked={profile.knowledgeAreas.includes(area)} /><span>{area}</span></label>) : <p>{t("knowledgeAreasPendingSync")}</p>}
      </fieldset>
      <button className="settings-primary-button" disabled={pending} type="submit">{pending ? t("saving") : t("save")}</button>
    </form>
    <dl className="profile-details-grid">
      <div><dt>{t("email")}</dt><dd>{profile.email || t("notProvided")}</dd></div>
      <div><dt>{t("emailStatus")}</dt><dd>{profile.emailVerified ? t("verified") : t("pendingVerification")}</dd></div>
      <div><dt>{t("accountType")}</dt><dd>{t(profile.accountMode === "CORPORATE" ? "corporate" : "individual")}</dd></div>
      <div><dt>{t("memberSince")}</dt><dd>{profile.createdAt ? new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(new Date(profile.createdAt)) : t("notProvided")}</dd></div>
      <div><dt>{t("signInMethods")}</dt><dd>{profile.signInMethods.length ? profile.signInMethods.map((method) => t(`provider.${method}` as never)).join(", ") : t("notProvided")}</dd></div>
      <div className="profile-details-wide"><dt>{t("institutions")}</dt><dd>{profile.institutions.length ? <ul>{profile.institutions.map((name) => <li key={name}>{name}</li>)}</ul> : t("noInstitutions")}</dd></div>
    </dl>
    <p className="profile-verification-note">{t("emailVerificationNotice")}</p>
  </section>;
}

export function NotificationSettings({ preferences }: { preferences: { academic: boolean; email: boolean; digest: boolean } }) {
  const t = useTranslations("PersonalSettings");
  const [state, action, pending] = useActionState(updateNotificationsAction, initialState);
  return <section className="settings-panel personal-settings-panel"><h2>{t("notificationsTitle")}</h2><form action={action} className="personal-settings-form">
    <label className="settings-check-row"><input type="checkbox" name="academic" defaultChecked={preferences.academic} /><span>{t("academicNotifications")}</span></label>
    <label className="settings-check-row"><input type="checkbox" name="email" defaultChecked={preferences.email} /><span>{t("emailNotifications")}</span></label>
    <label className="settings-check-row"><input type="checkbox" name="digest" defaultChecked={preferences.digest} /><span>{t("weeklyDigest")}</span></label>
    <button className="settings-secondary-button" disabled={pending} type="submit">{pending ? t("saving") : t("save")}</button><SaveState state={state} />
  </form></section>;
}

export function AccessibilitySettings({ preferences }: { preferences: { highContrast: boolean; reducedMotion: boolean; density: "COMFORTABLE" | "COMPACT"; colorScheme: "SYSTEM" | "LIGHT" | "DARK" } }) {
  const t = useTranslations("PersonalSettings");
  const [settings, setSettings] = useState(preferences);
  const [pending, startTransition] = useTransition();
  const [saveError, setSaveError] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    if (settings.colorScheme === "SYSTEM") delete root.dataset.theme;
    else root.dataset.theme = settings.colorScheme.toLowerCase();
    root.dataset.highContrast = String(settings.highContrast);
    root.dataset.reducedMotion = String(settings.reducedMotion);
    root.dataset.density = settings.density.toLowerCase();
  }, [settings]);
  function update(field: "highContrast" | "reducedMotion" | "density" | "colorScheme", value: string) {
    const previous = settings;
    setSaveError(false);
    setSettings((current) => ({ ...current, [field]: value }));
    startTransition(async () => {
      const result = await updateAccessibilityPreference(field, value);
      if (!result.ok) { setSettings(previous); setSaveError(true); }
    });
  }
  return <section className="settings-panel personal-settings-panel"><h2>{t("accessibilityTitle")}</h2>
    <div className="personal-settings-form">
      <fieldset className="settings-choice-group"><legend>{t("theme")}</legend>{(["SYSTEM", "LIGHT", "DARK"] as const).map((value) => <label className="settings-radio-row" key={value}><input type="radio" name="colorScheme" value={value} checked={settings.colorScheme === value} onChange={() => update("colorScheme", value)} /><span>{t(`themeOptions.${value}`)}</span></label>)}</fieldset>
      <fieldset className="settings-choice-group"><legend>{t("density")}</legend>{(["COMFORTABLE", "COMPACT"] as const).map((value) => <label className="settings-radio-row" key={value}><input type="radio" name="density" value={value} checked={settings.density === value} onChange={() => update("density", value)} /><span>{t(value === "COMPACT" ? "compact" : "comfortable")}</span></label>)}</fieldset>
      <label className="settings-check-row"><input type="checkbox" checked={settings.highContrast} onChange={(event) => update("highContrast", String(event.currentTarget.checked))} /><span>{t("highContrast")}</span></label>
      <label className="settings-check-row"><input type="checkbox" checked={settings.reducedMotion} onChange={(event) => update("reducedMotion", String(event.currentTarget.checked))} /><span>{t("reducedMotion")}</span></label>
      <p className="settings-autosave-status" role="status">{pending ? t("saving") : saveError ? t("saveFailed") : t("autoSaved")}</p>
    </div>
  </section>;
}
