import { consentRequired, hasConsent } from "@/lib/consent-server";
import { actor } from "@/lib/companion-id";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { loadCompanion, saveName } from "@/lib/store";
import { cleanName } from "@/lib/voice-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const limited = rateLimit(`companion:${clientIp(req)}`, 60, 10 * 60 * 1000);
  if (!limited.ok) {
    return Response.json(
      { error: "rate" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }
  const access = await actor();
  const stored = await loadCompanion(access);
  return Response.json(
    { name: stored.name, memories: stored.memories, persisted: stored.persisted },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(req: Request) {
  const limited = rateLimit(`companion:${clientIp(req)}`, 30, 10 * 60 * 1000);
  if (!limited.ok) {
    return Response.json(
      { error: "rate" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }
  const body = await req.json().catch(() => ({}));
  const name = cleanName(body?.name);
  if (!name) return Response.json({ error: "invalid" }, { status: 400 });
  const access = await actor();
  if (!(await hasConsent(access))) return consentRequired();
  const saved = await saveName(access, name);
  return Response.json(
    { name, persisted: saved.persisted },
    { headers: { "Cache-Control": "no-store" } },
  );
}
