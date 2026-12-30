import type { Locale } from "./locale";

// Ingreso con Google vía Google Identity Services (GIS), igual que Salvazion (PR #43 y #45).
// El botón oficial de Google entrega un ID token emitido para nuestro Client ID, así que
// Google muestra zallud.com en vez del dominio de Supabase. El servidor lo canjea por la sesión.

export const GIS_SRC = "https://accounts.google.com/gsi/client";

// Client ID web público de Zallud (no es secreto); es el mismo configurado en Supabase.
const DEFAULT_CLIENT_ID = "941925962721-9amegn00c273reuliqj2jknrbglpmf65.apps.googleusercontent.com";

export function googleClientId(raw: string | undefined = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID): string {
  const id = (raw || "").trim();
  return /^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$/.test(id) ? id : DEFAULT_CLIENT_ID;
}

// Orígenes JavaScript autorizados en Google Cloud. En otros (previews, local) se usa el flujo anterior.
export const GIS_ORIGINS = ["https://www.zallud.com", "https://zallud.com"];

export function gisOriginAllowed(origin: string): boolean {
  return GIS_ORIGINS.includes(origin);
}

export const GIS_LOCALE: Record<Locale, string> = { es: "es", en: "en", fr: "fr", it: "it", pt: "pt-BR" };

/** Google acepta anchos entre 200 y 400 px. */
export function gisWidth(available: number): number {
  return Math.max(200, Math.min(400, Math.floor(available || 320)));
}

export function gisButtonOptions(locale: Locale, available: number) {
  return {
    type: "standard",
    theme: "filled_black",
    size: "large",
    shape: "pill",
    text: "continue_with",
    // Logo fijo a la izquierda, igual que en Facebook, Microsoft y X (los cuatro logos en la misma columna).
    logo_alignment: "left",
    width: gisWidth(available),
    locale: GIS_LOCALE[locale] ?? GIS_LOCALE.es,
  };
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function hashNonce(raw: string): Promise<string> {
  return toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw))));
}

/** El hash SHA-256 va a Google y el valor original a Supabase, que compara ambos. */
export async function makeNonce(): Promise<{ raw: string; hashed: string }> {
  const raw = toHex(crypto.getRandomValues(new Uint8Array(32)));
  return { raw, hashed: await hashNonce(raw) };
}

export function cleanIdToken(raw: unknown): string {
  if (typeof raw !== "string" || raw.length > 8192) return "";
  return /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(raw) ? raw : "";
}

export function cleanNonce(raw: unknown): string {
  return typeof raw === "string" && /^[0-9a-f]{64}$/.test(raw) ? raw : "";
}

/** Mismo destino que /auth/callback tras un ingreso exitoso. */
export function afterGoogleSignIn(next: "/cuidado" | "/"): string {
  return next === "/" ? "/app?aviso=hola" : next;
}

/** Solo acepta el canje desde la misma página (evita que otro sitio inicie sesión ajena). */
export function sameOriginRequest(origin: string | null, host: string | null): boolean {
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host.split(",")[0].trim().toLowerCase();
  } catch {
    return false;
  }
}
