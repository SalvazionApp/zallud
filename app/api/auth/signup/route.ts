import { authClient } from "@/lib/auth";
import { actor } from "@/lib/companion-id";
import { cleanEmail, cleanPassword } from "@/lib/plan";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { getSupabase } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function taken(code: string | undefined, status: number | undefined) {
  return code === "email_exists" || code === "user_already_exists" || status === 422;
}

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
  const supabase = await authClient();
  if (!admin || !supabase) return Response.json({ error: "unavailable" }, { status: 503 });

  const created = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (created.error) {
    if (taken(created.error.code, created.error.status)) {
      return Response.json({ error: "exists" }, { status: 409 });
    }
    console.error(JSON.stringify({ service: "zallud", route: "auth", code: "signup" }));
    return Response.json({ error: "unavailable" }, { status: 503 });
  }

  const signed = await supabase.auth.signInWithPassword({ email, password });
  if (signed.error || !signed.data.user) {
    console.error(JSON.stringify({ service: "zallud", route: "auth", code: "signup-session" }));
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
  await actor();
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
