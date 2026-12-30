import { cookies } from "next/headers";
import { CONSENT_COOKIE, CONSENT_MAX_AGE, CONSENT_VERSION, consentSubject, consentValid, decodeConsent } from "./consent";
import { getSupabase } from "./supabase";

function log() {
  console.error(JSON.stringify({ service: "zallud", route: "consent", code: "store" }));
}

/** Consent counts only with a current, unrevoked record in public.consents (and device cookie for signed-in users, or verified signed device cookie for guests). */
export async function hasConsent(access: { id: string; signedIn: boolean; email: string; verifiedDevice?: boolean }): Promise<boolean> {
  if (access.signedIn) {
    const jar = await cookies();
    if (!consentValid(decodeConsent(jar.get(CONSENT_COOKIE)?.value), consentSubject(true, access.email))) return false;
  } else if (!access.verifiedDevice) {
    return false;
  }
  const db = getSupabase();
  if (!db) return false;
  const { data, error } = await db
    .from("consents")
    .select("version, terms, adult, sensitive_data, accepted_at, revoked_at")
    .eq("companion_id", access.id)
    .order("accepted_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) {
    log();
    return false;
  }
  if (!data || data.revoked_at || data.version !== CONSENT_VERSION) return false;
  if (!data.terms || !data.adult || !data.sensitive_data) return false;
  return Date.now() - Date.parse(String(data.accepted_at)) <= CONSENT_MAX_AGE * 1000;
}

/** Stores proof of consent. accepted_at is set by the database. */
export async function recordConsent(id: string, locale: string, improve: boolean): Promise<boolean> {
  const db = getSupabase();
  if (!db) return false;
  if (!improve && !(await withdrawImprove(id))) return false;
  const { error } = await db.from("consents").insert({
    companion_id: id,
    version: CONSENT_VERSION,
    locale,
    terms: true,
    adult: true,
    sensitive_data: true,
    improve_zallud: improve,
  });
  if (error) log();
  return !error;
}

export async function withdrawImprove(id: string): Promise<boolean> {
  const db = getSupabase();
  if (!db) return false;
  const { error } = await db
    .from("consents")
    .update({ improve_revoked_at: new Date().toISOString() })
    .eq("companion_id", id)
    .eq("improve_zallud", true)
    .is("improve_revoked_at", null);
  if (error) log();
  return !error;
}

export async function revokeConsent(id: string): Promise<boolean> {
  const db = getSupabase();
  if (!db) return false;
  if (!(await withdrawImprove(id))) return false;
  const { error } = await db
    .from("consents")
    .update({ revoked_at: new Date().toISOString() })
    .eq("companion_id", id)
    .is("revoked_at", null);
  if (error) log();
  return !error;
}

export function consentRequired() {
  return Response.json({ error: "consent" }, { status: 403, headers: { "Cache-Control": "no-store" } });
}
