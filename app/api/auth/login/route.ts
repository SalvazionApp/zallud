import { authClient } from "@/lib/auth";
import { actor } from "@/lib/companion-id";
import { cleanEmail } from "@/lib/plan";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const limited = rateLimit(`auth-login:${clientIp(req)}`, 10, 10 * 60 * 1000);
  if (!limited.ok) {
    return Response.json(
      { error: "rate" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }
  const body = await req.json().catch(() => ({}));
  const email = cleanEmail(body?.email);
  const password = typeof body?.password === "string" ? body.password : "";
  if (!email || !password) return Response.json({ error: "credentials" }, { status: 400 });

  const supabase = await authClient();
  if (!supabase) return Response.json({ error: "unavailable" }, { status: 503 });

  const signed = await supabase.auth.signInWithPassword({ email, password });
  if (signed.error || !signed.data.user) {
    if (signed.error?.code === "email_not_confirmed") {
      return Response.json({ error: "unconfirmed" }, { status: 403 });
    }
    return Response.json({ error: "credentials" }, { status: 401 });
  }
  await actor();
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
