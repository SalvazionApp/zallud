import { consentRequired, hasConsent } from "@/lib/consent-server";
import { refreshSessionDigest } from "@/lib/care-store";
import { actor } from "@/lib/companion-id";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { endVoiceSession, startVoiceSession } from "@/lib/store";
import { cleanName } from "@/lib/voice-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(req: Request) {
  const limited = rateLimit(`sessions:${clientIp(req)}`, 20, 10 * 60 * 1000);
  if (!limited.ok) {
    return Response.json(
      { error: "rate" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }
  const body = await req.json().catch(() => ({}));
  const access = await actor();
  if (body?.action === "end") {
    const sessionId = typeof body?.id === "string" ? body.id : "";
    if (!UUID.test(sessionId)) return Response.json({ error: "invalid" }, { status: 400 });
    await endVoiceSession(access, sessionId);
    await refreshSessionDigest(access.id, sessionId);
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  }
  if (!(await hasConsent(access))) return consentRequired();
  const started = await startVoiceSession(access, cleanName(body?.name));
  return Response.json(
    { id: started.id, persisted: started.persisted },
    { headers: { "Cache-Control": "no-store" } },
  );
}
