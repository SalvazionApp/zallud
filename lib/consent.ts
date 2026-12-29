/** Consent given before the first voice conversation. Shared by browser and server. */
export const CONSENT_VERSION = "2026-12-29.2";
export const CONSENT_COOKIE = "zallud_consent";
export const CONSENT_MAX_AGE = 60 * 60 * 24 * 365;

/**
 * improve: optional, separate permission to use conversations (anonymized where possible) to improve Zallud.
 * It is never required to use the service and can be withdrawn on its own.
 */
export type ConsentRecord = { version: string; acceptedAt: string; locale: string; subject: string; improve: boolean };

/** Binds consent to the account that gave it, without keeping the email in the record. Not a security control. */
export function consentSubject(signedIn: boolean, email: string): string {
  if (!signedIn) return "anon";
  let h1 = 0x811c9dc5;
  let h2 = 5381;
  const text = email.trim().toLowerCase();
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = (Math.imul(h2, 33) ^ c) >>> 0;
  }
  return "u" + h1.toString(16) + h2.toString(16);
}

export function makeConsent(subject: string, locale: string, improve = false, now = new Date()): ConsentRecord {
  return { version: CONSENT_VERSION, acceptedAt: now.toISOString(), locale, subject, improve: improve === true };
}

export function encodeConsent(record: ConsentRecord): string {
  return [record.version, String(Date.parse(record.acceptedAt)), record.locale, record.subject, record.improve ? "i1" : "i0"].join("~");
}

export function decodeConsent(raw: string | null | undefined): ConsentRecord | null {
  if (!raw || raw.length > 120) return null;
  const [version, ms, locale, subject, improve, extra] = raw.split("~");
  if (extra !== undefined || !version || !/^\d{10,15}$/.test(ms || "")) return null;
  if (!/^[a-z]{2}$/.test(locale || "") || !/^(anon|u[0-9a-f]{2,16})$/.test(subject || "")) return null;
  if (improve !== "i0" && improve !== "i1") return null;
  return { version, acceptedAt: new Date(Number(ms)).toISOString(), locale, subject, improve: improve === "i1" };
}

/** Checks the two required consents (terms and adult, sensitive data). The optional improve flag is not checked. */
export function consentValid(record: ConsentRecord | null, subject?: string, now = Date.now()): boolean {
  if (!record || record.version !== CONSENT_VERSION) return false;
  const at = Date.parse(record.acceptedAt);
  if (!Number.isFinite(at) || at > now + 24 * 3600 * 1000 || now - at > CONSENT_MAX_AGE * 1000) return false;
  return subject === undefined || record.subject === subject;
}

/* Browser only. */
export function readBrowserConsent(): ConsentRecord | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp("(?:^|; )" + CONSENT_COOKIE + "=([^;]+)"));
  return decodeConsent(match?.[1]);
}

function writeCookie(record: ConsentRecord) {
  const secure = window.location.protocol === "https:" ? "; secure" : "";
  document.cookie = CONSENT_COOKIE + "=" + encodeConsent(record) + "; path=/; max-age=" + CONSENT_MAX_AGE + "; samesite=lax" + secure;
  try {
    localStorage.setItem(
      CONSENT_COOKIE,
      JSON.stringify({ ...record, terms: true, sensitiveData: true, adult: true, improveZallud: record.improve }),
    );
  } catch {
    /* The cookie is enough. */
  }
}

export function storeBrowserConsent(record: ConsentRecord) {
  writeCookie(record);
}

/** Withdraws only the optional permission to improve Zallud. The service consent stays valid. */
export function withdrawImproveConsent(): ConsentRecord | null {
  const record = readBrowserConsent();
  if (!record || !consentValid(record)) return null;
  const next = { ...record, improve: false };
  writeCookie(next);
  return next;
}

export function clearBrowserConsent() {
  document.cookie = CONSENT_COOKIE + "=; path=/; max-age=0; samesite=lax";
  try {
    localStorage.removeItem(CONSENT_COOKIE);
  } catch {
    /* Nothing stored. */
  }
}

/** Records the consent on the server before the voice session is requested. */
export async function saveServerConsent(record: ConsentRecord): Promise<"ok" | "account" | "failed"> {
  try {
    const res = await fetch("/api/consent", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        version: record.version,
        locale: record.locale,
        terms: true,
        adult: true,
        sensitiveData: true,
        improve: record.improve,
      }),
    });
    if (res.ok) return "ok";
    return res.status === 402 ? "account" : "failed";
  } catch {
    return "failed";
  }
}

export async function revokeServerConsent(scope: "all" | "improve"): Promise<"ok" | "auth" | "failed"> {
  try {
    const res = await fetch("/api/consent?scope=" + scope, { method: "DELETE" });
    if (res.ok) return "ok";
    return res.status === 401 ? "auth" : "failed";
  } catch {
    return "failed";
  }
}
