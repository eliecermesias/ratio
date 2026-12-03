"use client";

import { changeLocaleAction } from "./locale-actions";
import { useTranslations } from "next-intl";

export function LanguageSettings({ locale }: { locale: string }) {
  const t = useTranslations("Preferences");
  return <section className="settings-panel personal-settings-panel"><h2>{t("language")}</h2><form action={changeLocaleAction} className="language-choice-grid" onChange={(event) => event.currentTarget.requestSubmit()}>
    <label className={`language-choice-card ${locale === "es-CO" ? "selected" : ""}`}><input type="radio" name="locale" value="es-CO" defaultChecked={locale === "es-CO"} /><span className="language-choice-mark" aria-hidden="true">ES</span><span><strong>{t("spanish")}</strong></span></label>
    <label className={`language-choice-card ${locale === "en" ? "selected" : ""}`}><input type="radio" name="locale" value="en" defaultChecked={locale === "en"} /><span className="language-choice-mark" aria-hidden="true">EN</span><span><strong>{t("english")}</strong></span></label>
  </form><p className="settings-autosave-status">{t("autoSaved")}</p></section>;
}
