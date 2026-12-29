export const LOCALES = ["en", "es", "fr", "it", "pt"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "es";
export const LOCALE_COOKIE = "zallud_locale";
export const LOCALE_PICK_COOKIE = "zallud_locale_pick";

export type LocalePick = "user" | "place";

export const localeMeta: Record<
  Locale,
  {
    flag: string;
    name: string;
    htmlLang: string;
    speechLang: string;
    languageHint: string;
    spokenName: string;
  }
> = {
  en: {
    flag: "usa",
    name: "English",
    htmlLang: "en",
    speechLang: "en-US",
    languageHint: "en",
    spokenName: "English",
  },
  es: {
    flag: "spain",
    name: "Español",
    htmlLang: "es",
    speechLang: "es-CL",
    languageHint: "es-MX",
    spokenName: "español de Chile",
  },
  fr: {
    flag: "france",
    name: "Français",
    htmlLang: "fr",
    speechLang: "fr-FR",
    languageHint: "fr",
    spokenName: "français",
  },
  it: {
    flag: "italy",
    name: "Italiano",
    htmlLang: "it",
    speechLang: "it-IT",
    languageHint: "it",
    spokenName: "italiano",
  },
  pt: {
    flag: "brazil",
    name: "Português",
    htmlLang: "pt",
    speechLang: "pt-BR",
    languageHint: "pt-BR",
    spokenName: "português do Brasil",
  },
};

export function isLocale(value: string | null | undefined): value is Locale {
  return LOCALES.includes(value as Locale);
}

export function isLocalePick(value: string | null | undefined): value is LocalePick {
  return value === "user" || value === "place";
}

export function parseLocale(value: unknown): Locale {
  return isLocale(String(value ?? "")) ? (value as Locale) : DEFAULT_LOCALE;
}

export function localeCookieHeader(locale: Locale) {
  return `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=31536000; SameSite=Lax`;
}
