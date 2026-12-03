export const supportedLocales = ["es-CO", "en"] as const;
export type AppLocale = (typeof supportedLocales)[number];

export function resolveLocale(preferred?: string | null, cookie?: string | null): AppLocale {
  if (supportedLocales.includes(preferred as AppLocale)) return preferred as AppLocale;
  if (supportedLocales.includes(cookie as AppLocale)) return cookie as AppLocale;
  return "es-CO";
}
