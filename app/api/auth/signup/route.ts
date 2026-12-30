import { confirmLink, sendAccountMail } from "@/lib/account-mail";
import { publicOrigin } from "@/lib/billing-rules";
import { cleanEmail, cleanPassword } from "@/lib/plan";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { getSupabase } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function taken(code: string | undefined, status: number | undefined) {
  return code === "email_exists" || code === "user_already_exists" || status === 422;
}

// Crea la cuenta sin confirmar y envía el correo de confirmación desde info@salvazion.org.
// La sesión empieza recién cuando la persona confirma su correo.
export async function POST(req: Request) {
  const limited = rateLimit(`auth-signup:${clientIp(req)}`, 5, 10 * 60 * 1000);
  if (!limited.ok) {
    return Response.json(
      { error: "rate" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }
  const body = await req.json().catch(() => ({}));
  const email = cleanEmail(body?.email);
  const password = cleanPassword(body?.password);
  if (!email) return Response.json({ error: "email" }, { status: 400 });
  if (!password) return Response.json({ error: "password" }, { status: 400 });

  const admin = getSupabase();
  if (!admin) return Response.json({ error: "unavailable" }, { status: 503 });

  const origin = publicOrigin(req.headers.get("x-forwarded-host") || req.headers.get("host"));
  const link = await admin.auth.admin.generateLink({
    type: "signup",
    email,
    password,
    options: { redirectTo: `${origin}/auth/confirm` },
  });
  if (link.error) {
    if (taken(link.error.code, link.error.status)) {
      return Response.json({ error: "exists" }, { status: 409 });
    }
    console.error(JSON.stringify({ service: "zallud", route: "auth", code: "signup" }));
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
  const hashed = link.data.properties?.hashed_token || "";
  if (!hashed) {
    console.error(JSON.stringify({ service: "zallud", route: "auth", code: "signup-link" }));
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
  const sent = await sendAccountMail("confirm", email, confirmLink(origin, "confirm", hashed, body?.next));
  if (!sent) return Response.json({ error: "mail" }, { status: 503 });
  return Response.json(
    { ok: true, confirm: true },
    { headers: { "Cache-Control": "no-store" } },
  );
}
