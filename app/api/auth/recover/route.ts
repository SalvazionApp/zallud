import { confirmLink, sendAccountMail } from "@/lib/account-mail";
import { publicOrigin } from "@/lib/billing-rules";
import { cleanEmail } from "@/lib/plan";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { getSupabase } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// «¿Olvidaste tu contraseña?». La respuesta es siempre la misma, exista o no la cuenta,
// para no revelar qué correos están registrados.
export async function POST(req: Request) {
  const limited = rateLimit(`auth-recover:${clientIp(req)}`, 5, 15 * 60 * 1000);
  if (!limited.ok) {
    return Response.json(
      { error: "rate" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }
  const body = await req.json().catch(() => ({}));
  const email = cleanEmail(body?.email);
  if (!email) return Response.json({ error: "email" }, { status: 400 });

  const admin = getSupabase();
  if (!admin) return Response.json({ error: "unavailable" }, { status: 503 });

  const origin = publicOrigin(req.headers.get("x-forwarded-host") || req.headers.get("host"));
  const link = await admin.auth.admin.generateLink({
    type: "recovery",
    email,
    options: { redirectTo: `${origin}/reset-password` },
  });
  if (link.error) {
    // Cuenta inexistente: se responde igual que si existiera.
    if (link.error.status === 404 || link.error.code === "user_not_found") {
      return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
    }
    console.error(JSON.stringify({ service: "zallud", route: "auth", code: "recover" }));
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
  const hashed = link.data.properties?.hashed_token || "";
  if (hashed) {
    const sent = await sendAccountMail("recovery", email, confirmLink(origin, "recovery", hashed));
    if (!sent) return Response.json({ error: "mail" }, { status: 503 });
  }
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
