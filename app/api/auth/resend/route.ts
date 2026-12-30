import { confirmLink, sendAccountMail } from "@/lib/account-mail";
import { publicOrigin } from "@/lib/billing-rules";
import { cleanEmail } from "@/lib/plan";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { getSupabase } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Reenvía el correo de confirmación solo si la cuenta existe y todavía no está confirmada.
// La respuesta es neutra en todos los casos.
export async function POST(req: Request) {
  const limited = rateLimit(`auth-resend:${clientIp(req)}`, 3, 15 * 60 * 1000);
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

  const neutral = () => Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  const found = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/admin/users?page=1&per_page=50&filter=${encodeURIComponent(email)}`,
    {
      headers: {
        apikey: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
        authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY || ""}`,
      },
      cache: "no-store",
    },
  ).catch(() => null);
  if (!found || !found.ok) return Response.json({ error: "unavailable" }, { status: 503 });
  const list = (await found.json().catch(() => null)) as
    | { users?: { email?: string; email_confirmed_at?: string | null; confirmed_at?: string | null }[] }
    | null;
  const user = list?.users?.find((u) => (u.email || "").toLowerCase() === email);
  if (!user || user.email_confirmed_at || user.confirmed_at) return neutral();

  const origin = publicOrigin(req.headers.get("x-forwarded-host") || req.headers.get("host"));
  // La cuenta ya existe sin confirmar: generateLink solo crea un enlace nuevo y no cambia la contraseña.
  const link = await admin.auth.admin.generateLink({
    type: "signup",
    email,
    password: crypto.randomUUID() + "Aa1!",
    options: { redirectTo: `${origin}/auth/confirm` },
  });
  const hashed = link.data.properties?.hashed_token || "";
  if (link.error || !hashed) {
    console.error(JSON.stringify({ service: "zallud", route: "auth", code: "resend" }));
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
  const sent = await sendAccountMail("confirm", email, confirmLink(origin, "confirm", hashed, body?.next));
  if (!sent) return Response.json({ error: "mail" }, { status: 503 });
  return neutral();
}
