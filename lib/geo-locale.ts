import { DEFAULT_LOCALE, isLocale, isLocalePick, type Locale, type LocalePick } from "./locale";

/**
 * Language for a visit that has not chosen a flag yet.
 * A known country uses its language when Zallud speaks it.
 * Any other known country uses English. An unknown place stays Spanish.
 * The point lookup is intentionally inset, so a border stays with the country.
 */

const SPANISH = [
  "ES", "MX", "AR", "CO", "CL", "PE", "VE", "EC", "GT", "CU", "BO", "DO", "HN", "PY",
  "SV", "NI", "CR", "PA", "UY", "PR", "GQ", "AD",
] as const;

const PORTUGUESE = ["BR", "PT", "AO", "MZ", "CV", "GW", "ST", "TL"] as const;

const FRENCH = [
  "FR", "BE", "LU", "MC", "HT", "SN", "CI", "ML", "BF", "NE", "TG", "BJ", "GA", "CG",
  "CD", "CF", "CM", "MG", "DJ", "KM", "GN", "TD", "BI", "GP", "MQ", "GF", "RE", "YT",
  "PM", "WF", "PF", "NC", "BL", "MF",
] as const;

const ITALIAN = ["IT", "SM", "VA"] as const;

const COUNTRY_LOCALE: Record<string, Locale> = {};
for (const code of SPANISH) COUNTRY_LOCALE[code] = "es";
for (const code of PORTUGUESE) COUNTRY_LOCALE[code] = "pt";
for (const code of FRENCH) COUNTRY_LOCALE[code] = "fr";
for (const code of ITALIAN) COUNTRY_LOCALE[code] = "it";

type Region = {
  locale: Locale;
  south: number;
  north: number;
  west: number;
  east: number;
};

// Smaller and easily confused places come first. Boxes stay inside the country.
const REGIONS: Region[] = [
  { locale: "pt", south: 36.95, north: 42.15, west: -9.55, east: -6.18 },
  { locale: "pt", south: 36.9, north: 39.8, west: -31.3, east: -24.9 },
  { locale: "pt", south: 32.6, north: 33.2, west: -17.3, east: -16.2 },
  { locale: "es", south: 36.0, north: 43.55, west: -9.35, east: -0.2 },
  { locale: "es", south: 36.3, north: 42.55, west: -0.2, east: 3.4 },
  { locale: "es", south: 27.6, north: 29.45, west: -18.2, east: -13.3 },
  { locale: "en", south: 51.35, north: 55.45, west: -10.6, east: -5.9 },
  { locale: "en", south: 49.85, north: 58.75, west: -7.6, east: 1.8 },
  { locale: "fr", south: 49.5, north: 51.5, west: 2.5, east: 6.4 },
  { locale: "fr", south: 47.6, north: 49.5, west: 7.0, east: 8.25 },
  { locale: "fr", south: 41.3, north: 43.05, west: 8.5, east: 9.65 },
  { locale: "fr", south: 42.4, north: 51.05, west: -4.9, east: 7.55 },
  { locale: "it", south: 36.6, north: 38.35, west: 12.3, east: 15.7 },
  { locale: "it", south: 37.9, north: 46.6, west: 6.7, east: 18.55 },
  { locale: "es", south: 17.9, north: 18.55, west: -67.3, east: -65.2 },
  { locale: "es", south: 19.8, north: 23.3, west: -84.9, east: -74.1 },
  { locale: "es", south: 17.6, north: 19.95, west: -72.0, east: -68.3 },
  { locale: "en", south: 25.0, north: 31.1, west: -87.7, east: -80.0 },
  { locale: "en", south: 25.85, north: 36.5, west: -104.5, east: -93.5 },
  { locale: "en", south: 31.7, north: 32.0, west: -106.6, east: -106.2 },
  { locale: "en", south: 32.7, north: 42.1, west: -124.5, east: -114.1 },
  { locale: "en", south: 31.4, north: 37.0, west: -114.8, east: -103.0 },
  { locale: "fr", south: 45.0, north: 51.5, west: -74.4, east: -64.0 },
  { locale: "en", south: 42.0, north: 50.0, west: -95.0, east: -74.4 },
  { locale: "en", south: 48.5, north: 60.0, west: -141.0, east: -95.0 },
  { locale: "en", south: 43.5, north: 51.5, west: -67.5, east: -52.5 },
  { locale: "en", south: 33.0, north: 49.4, west: -124.8, east: -66.9 },
  { locale: "en", south: 54.0, north: 71.5, west: -168.0, east: -130.0 },
  { locale: "en", south: 18.8, north: 22.3, west: -160.3, east: -154.7 },
  { locale: "en", south: 15.9, north: 18.5, west: -89.2, east: -87.4 },
  { locale: "es", south: 14.5, north: 32.65, west: -117.2, east: -86.7 },
  { locale: "en", south: 17.7, north: 18.55, west: -78.4, east: -76.2 },
  { locale: "es", south: 7.2, north: 18.5, west: -92.3, east: -77.5 },
  { locale: "en", south: 1.2, north: 8.5, west: -61.4, east: -56.5 },
  { locale: "en", south: 2.0, north: 6.0, west: -58.0, east: -54.0 },
  { locale: "fr", south: 2.2, north: 5.7, west: -54.5, east: -51.6 },
  { locale: "es", south: -4.3, north: 12.5, west: -79.0, east: -66.9 },
  { locale: "es", south: 0.7, north: 12.2, west: -73.3, east: -59.8 },
  { locale: "es", south: -5.05, north: 1.45, west: -81.1, east: -75.2 },
  { locale: "es", south: -18.35, north: -0.05, west: -81.35, east: -68.65 },
  { locale: "es", south: -22.9, north: -9.6, west: -69.6, east: -57.5 },
  { locale: "es", south: -35.0, north: -30.15, west: -58.5, east: -53.2 },
  { locale: "es", south: -55.9, north: -17.4, west: -75.8, east: -54.9 },
  { locale: "pt", south: -33.6, north: 4.5, west: -54.5, east: -34.8 },
  { locale: "en", south: -39.2, north: -10.5, west: 113.0, east: 153.7 },
  { locale: "en", south: -47.3, north: -34.3, west: 166.0, east: 178.6 },
];

export function localeFromCountry(
  country: string | null | undefined,
  region?: string | null,
): Locale {
  const code = (country || "").trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code) || code === "XX") return DEFAULT_LOCALE;
  if (code === "CA" && (region || "").trim().toUpperCase() === "QC") return "fr";
  return COUNTRY_LOCALE[code] ?? "en";
}

export function localeFromPoint(lat: number, lng: number): Locale | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  for (const region of REGIONS) {
    if (lat >= region.south && lat <= region.north && lng >= region.west && lng <= region.east) {
      return region.locale;
    }
  }
  return null;
}

export function resolveRequestLocale(input: {
  saved: string | null | undefined;
  pick: string | null | undefined;
  country: string | null | undefined;
  region?: string | null;
}): { locale: Locale; pick: LocalePick | null } {
  const pick = isLocalePick(input.pick) ? input.pick : null;
  if (pick && isLocale(input.saved)) return { locale: input.saved, pick };
  return { locale: localeFromCountry(input.country, input.region), pick: null };
}
