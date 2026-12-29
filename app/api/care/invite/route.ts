import { actor } from "@/lib/companion-id";
import { inviteCode } from "@/lib/care-store";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const limited = rateLimit(`care-invite:${clientIp(req)}`, 30, 10 * 60 * 1000);
  if (!limited.ok) {
    return Response.json(
      { error: "rate" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }
  const access = await actor();
  if (!access.signedIn) return Response.json({ error: "account" }, { status: 401 });
  const invite = await inviteCode(access);
  if (!invite.ready) return Response.json({ error: "unavailable" }, { status: 503 });
  return Response.json({ code: invite.code }, { headers: { "Cache-Control": "no-store" } });
}
