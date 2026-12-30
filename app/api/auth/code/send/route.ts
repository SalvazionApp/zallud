import { issueEmailLoginCode } from "@/lib/email-code";
import { cleanEmail } from "@/lib/plan";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Envía un código de 6 dígitos de un solo uso desde info@salvazion.org. Respuesta neutra. */
export async function POST(req: Request) {
  const ip = clientIp(req);
  const limited = rateLimit(`auth-code-send:${ip}`, 8, 10 * 60 * 1000);
  if (!limited.ok) {
    return Response.json(
      { error: "rate" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }
  const body = await req.json().catch(() => ({}));
  const email = cleanEmail(body?.email);
  if (!email) return Response.json({ error: "email" }, { status: 400 });

  const issued = await issueEmailLoginCode(email, ip);
  if (issued.status === "rate") {
    return Response.json({ error: "rate" }, { status: 429 });
  }
  if (issued.status === "mail") {
    return Response.json({ error: "mail" }, { status: 503 });
  }
  if (issued.status === "unavailable") {
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
