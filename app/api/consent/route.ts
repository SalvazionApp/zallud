import { actor } from "@/lib/companion-id";
import { CONSENT_VERSION } from "@/lib/consent";
import { recordConsent, revokeConsent, withdrawImprove } from "@/lib/consent-server";
import { LOCALES } from "@/lib/locale";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function reply(body: object, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** Records the consent given before the first conversation. */
export async function POST(req: Request) {
  const limited = rateLimit(`consent:${clientIp(req)}`, 20, 10 * 60 * 1000);
  if (!limited.ok) return reply({ error: "rate" }, 429);
  const access = await actor();
  if (!access.signedIn) return reply({ error: "account" }, 402);
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || body.version !== CONSENT_VERSION || body.terms !== true || body.adult !== true || body.sensitiveData !== true) {
    return reply({ error: "invalid" }, 400);
  }
  const locale = LOCALES.find((item) => item === body.locale);
  if (!locale) return reply({ error: "invalid" }, 400);
  const ok = await recordConsent(access.id, locale, body.improve === true);
  return ok ? reply({ ok: true }) : reply({ error: "unavailable" }, 503);
}

/** Withdraws the whole consent, or only the optional permission to improve Zallud (?scope=improve). */
export async function DELETE(req: Request) {
  const limited = rateLimit(`consent-revoke:${clientIp(req)}`, 20, 10 * 60 * 1000);
  if (!limited.ok) return reply({ error: "rate" }, 429);
  const access = await actor();
  // Signed out: nothing can be withdrawn here. The page asks the person to sign in.
  if (!access.signedIn) return reply({ error: "auth" }, 401);
  const onlyImprove = new URL(req.url).searchParams.get("scope") === "improve";
  const ok = onlyImprove ? await withdrawImprove(access.id) : await revokeConsent(access.id);
  return ok ? reply({ ok: true }) : reply({ error: "unavailable" }, 503);
}
