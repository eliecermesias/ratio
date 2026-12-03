export type SettingsLocale = "es-CO" | "en";

export function formatSettingsDateTime(value: string | Date, locale: SettingsLocale) {
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}
