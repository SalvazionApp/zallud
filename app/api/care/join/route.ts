import { actor } from "@/lib/companion-id";
import { joinCare } from "@/lib/care-store";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const limited = rateLimit(`care-join:${clientIp(req)}`, 12, 10 * 60 * 1000);
  if (!limited.ok) {
    return Response.json(
      { error: "rate" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }
  const body = await req.json().catch(() => ({}));
  const access = await actor();
  const joined = await joinCare(access, body?.code);
  if (!joined.ok) {
    const status =
      joined.error === "account" ? 401 : joined.error === "unavailable" ? 503 : 400;
    return Response.json({ error: joined.error || "invalid" }, { status });
  }
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
