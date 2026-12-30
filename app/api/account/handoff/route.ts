import { actor, readVerifiedDeviceId } from "@/lib/companion-id";
import { applyGuestHandoff, inspectGuestHandoff } from "@/lib/guest-trial";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const limited = rateLimit(`handoff-get:${clientIp(req)}`, 60, 10 * 60 * 1000);
  if (!limited.ok) return Response.json({ error: "rate" }, { status: 429 });
  const access = await actor();
  if (!access.signedIn) {
    return Response.json(
      { available: false, hasName: false, memoryCount: 0, sessionCount: 0 },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
  const deviceId = await readVerifiedDeviceId();
  if (!deviceId) {
    return Response.json(
      { available: false, hasName: false, memoryCount: 0, sessionCount: 0 },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
  const summary = await inspectGuestHandoff(deviceId, access.id);
  return Response.json(summary, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const limited = rateLimit(`handoff-post:${clientIp(req)}`, 15, 10 * 60 * 1000);
  if (!limited.ok) return Response.json({ error: "rate" }, { status: 429 });
  const access = await actor();
  if (!access.signedIn) return Response.json({ error: "auth" }, { status: 401 });
  const deviceId = await readVerifiedDeviceId();
  if (!deviceId) return Response.json({ error: "none" }, { status: 404 });

  const body = (await req.json().catch(() => null)) as { action?: unknown } | null;
  const action = body?.action === "move" ? "move" : body?.action === "discard" ? "discard" : null;
  if (!action) return Response.json({ error: "invalid" }, { status: 400 });

  const result = await applyGuestHandoff(deviceId, access.id, action);
  if (!result.ok) return Response.json({ error: "none" }, { status: 409 });
  return Response.json({ ok: true, moved: Boolean(result.moved) }, { headers: { "Cache-Control": "no-store" } });
}
