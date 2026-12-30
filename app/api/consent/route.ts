import { actor } from "@/lib/companion-id";
import { CONSENT_VERSION } from "@/lib/consent";
import { recordConsent, revokeConsent, withdrawImprove } from "@/lib/consent-server";
import { LOCALES } from "@/lib/locale";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { getSupabase } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function reply(body: object, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** Records the consent given before the first conversation (account or verified guest device). */
export async function POST(req: Request) {
  const limited = rateLimit(`consent:${clientIp(req)}`, 20, 10 * 60 * 1000);
  if (!limited.ok) return reply({ error: "rate" }, 429);
  const access = await actor();
  if (!access.signedIn && !access.verifiedDevice) return reply({ error: "unavailable" }, 503);
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || body.version !== CONSENT_VERSION || body.terms !== true || body.adult !== true || body.sensitiveData !== true) {
    return reply({ error: "invalid" }, 400);
  }
  const locale = LOCALES.find((item) => item === body.locale);
  if (!locale) return reply({ error: "invalid" }, 400);

  if (!access.signedIn) {
    const db = getSupabase();
    if (!db) return reply({ error: "unavailable" }, 503);
    const { error } = await db
      .from("companions")
      .upsert({ id: access.id, updated_at: new Date().toISOString() }, { onConflict: "id", ignoreDuplicates: true });
    if (error) return reply({ error: "unavailable" }, 503);
  }

  // Los datos de prueba sin cuenta nunca se usan para mejorar Zallud.
  const improve = access.signedIn ? body.improve === true : false;
  const ok = await recordConsent(access.id, locale, improve);
  return ok ? reply({ ok: true }) : reply({ error: "unavailable" }, 503);
}

/** Withdraws the whole consent, or only the optional permission to improve Zallud (?scope=improve). */
export async function DELETE(req: Request) {
  const limited = rateLimit(`consent-revoke:${clientIp(req)}`, 20, 10 * 60 * 1000);
  if (!limited.ok) return reply({ error: "rate" }, 429);
  const access = await actor();
  // Signed out without a verified device: nothing can be withdrawn here. The page asks the person to sign in.
  if (!access.signedIn && !access.verifiedDevice) return reply({ error: "auth" }, 401);
  const onlyImprove = new URL(req.url).searchParams.get("scope") === "improve";
  if (!access.signedIn) {
    // Invitado: puede retirar su propio consentimiento y se borran los datos de su prueba sin cuenta.
    const db = getSupabase();
    if (!db) return reply({ error: "unavailable" }, 503);
    if (onlyImprove) return reply({ ok: true });
    const { error } = await db.from("companions").delete().eq("id", access.id).is("user_id", null);
    return error ? reply({ error: "unavailable" }, 503) : reply({ ok: true });
  }
  const ok = onlyImprove ? await withdrawImprove(access.id) : await revokeConsent(access.id);
  return ok ? reply({ ok: true }) : reply({ error: "unavailable" }, 503);
}
