import { consentRequired, hasConsent } from "@/lib/consent-server";
import { actor } from "@/lib/companion-id";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { addTurn } from "@/lib/store";
import { cleanTranscript } from "@/lib/voice-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(req: Request) {
  const limited = rateLimit(`turns:${clientIp(req)}`, 120, 10 * 60 * 1000);
  if (!limited.ok) {
    return Response.json(
      { error: "rate" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }
  const body = await req.json().catch(() => ({}));
  const sessionId = typeof body?.sessionId === "string" ? body.sessionId : "";
  const role = body?.role === "user" || body?.role === "assistant" ? body.role : "";
  const transcript = cleanTranscript(body?.transcript);
  if (!UUID.test(sessionId) || !role || !transcript) {
    return Response.json({ error: "invalid" }, { status: 400 });
  }
  const access = await actor();
  if (!(await hasConsent(access))) return consentRequired();
  const saved = await addTurn(access, sessionId, role, transcript);
  return Response.json(
    { ok: true, persisted: saved.persisted },
    { headers: { "Cache-Control": "no-store" } },
  );
}
