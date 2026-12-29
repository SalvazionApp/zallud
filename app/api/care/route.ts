import { actor } from "@/lib/companion-id";
import { loadCareBoard } from "@/lib/care-store";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const limited = rateLimit(`care:${clientIp(req)}`, 60, 10 * 60 * 1000);
  if (!limited.ok) {
    return Response.json(
      { error: "rate" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }
  const url = new URL(req.url);
  const person = url.searchParams.get("person") || "";
  const days = Number(url.searchParams.get("days") || "7");
  const access = await actor();
  const board = await loadCareBoard(access, person, days);
  return Response.json(board, { headers: { "Cache-Control": "no-store" } });
}
