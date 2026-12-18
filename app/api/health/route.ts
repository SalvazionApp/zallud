export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Liveness only. No database call, no secrets, no dependency probe. */
export function GET() {
  return Response.json(
    { ok: true, service: "zallud", check: "liveness" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
