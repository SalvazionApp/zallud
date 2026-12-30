import { authClient } from "@/lib/auth";
import { cleanPassword } from "@/lib/plan";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Guarda la nueva contraseña con la sesión que abrió el enlace de recuperación.
export async function POST(req: Request) {
  const limited = rateLimit(`auth-password:${clientIp(req)}`, 10, 10 * 60 * 1000);
  if (!limited.ok) {
    return Response.json(
      { error: "rate" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }
  const body = await req.json().catch(() => ({}));
  const password = cleanPassword(body?.password);
  if (!password) return Response.json({ error: "password" }, { status: 400 });

  const supabase = await authClient();
  if (!supabase) return Response.json({ error: "unavailable" }, { status: 503 });
  const { data } = await supabase.auth.getUser();
  if (!data.user) return Response.json({ error: "session" }, { status: 401 });

  const updated = await supabase.auth.updateUser({ password });
  if (updated.error) {
    if (updated.error.code === "same_password") {
      return Response.json({ error: "same" }, { status: 400 });
    }
    if (updated.error.code === "weak_password") {
      return Response.json({ error: "password" }, { status: 400 });
    }
    console.error(JSON.stringify({ service: "zallud", route: "auth", code: "password" }));
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
