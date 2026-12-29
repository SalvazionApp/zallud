import { consentRequired, hasConsent } from "@/lib/consent-server";
import { actor } from "@/lib/companion-id";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { addMemory, removeMemory } from "@/lib/store";
import { cleanMemory } from "@/lib/voice-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(req: Request) {
  const limited = rateLimit(`memories:${clientIp(req)}`, 30, 10 * 60 * 1000);
  if (!limited.ok) {
    return Response.json(
      { error: "rate" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }
  const body = await req.json().catch(() => ({}));
  const text = cleanMemory(body?.text);
  if (!text) return Response.json({ error: "invalid" }, { status: 400 });
  const access = await actor();
  if (!(await hasConsent(access))) return consentRequired();
  const saved = await addMemory(access, text);
  return Response.json(
    { ok: true, persisted: saved.persisted, memory: saved.memory },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function DELETE(req: Request) {
  const limited = rateLimit(`memories:${clientIp(req)}`, 30, 10 * 60 * 1000);
  if (!limited.ok) {
    return Response.json(
      { error: "rate" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }
  const body = await req.json().catch(() => ({}));
  const memoryId = typeof body?.id === "string" ? body.id : "";
  if (!UUID.test(memoryId)) return Response.json({ error: "invalid" }, { status: 400 });
  const access = await actor();
  const removed = await removeMemory(access, memoryId);
  if (!removed.ok) return Response.json({ error: "unavailable" }, { status: 503 });
  return Response.json(
    { ok: true, persisted: removed.persisted },
    { headers: { "Cache-Control": "no-store" } },
  );
}
