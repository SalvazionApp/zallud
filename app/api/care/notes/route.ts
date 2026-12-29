import { actor } from "@/lib/companion-id";
import { addCareNote } from "@/lib/care-store";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const limited = rateLimit(`care-notes:${clientIp(req)}`, 30, 10 * 60 * 1000);
  if (!limited.ok) {
    return Response.json(
      { error: "rate" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }
  const body = await req.json().catch(() => ({}));
  const access = await actor();
  const companionId = typeof body?.person === "string" ? body.person : "";
  const saved = await addCareNote(access, companionId, body?.body);
  if (!saved.ok) {
    const status =
      saved.error === "account"
        ? 401
        : saved.error === "forbidden"
          ? 403
          : saved.error === "unavailable"
            ? 503
            : 400;
    return Response.json({ error: saved.error || "invalid" }, { status });
  }
  return Response.json({ note: saved.note }, { headers: { "Cache-Control": "no-store" } });
}
