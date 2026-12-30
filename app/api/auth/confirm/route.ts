import { authClient } from "@/lib/auth";
import { actor } from "@/lib/companion-id";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Confirma el correo (type=signup) o abre la sesión de recuperación (type=recovery).
// Se llama con POST desde el botón de /auth/confirm, así los antivirus que abren enlaces no gastan el token.
export async function POST(req: Request) {
  const limited = rateLimit(`auth-confirm:${clientIp(req)}`, 10, 10 * 60 * 1000);
  if (!limited.ok) {
    return Response.json(
      { error: "rate" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }
  const body = await req.json().catch(() => ({}));
  const tokenHash = typeof body?.token_hash === "string" ? body.token_hash : "";
  const type = body?.type === "recovery" ? "recovery" : body?.type === "signup" ? "signup" : "";
  if (!type || !/^[A-Za-z0-9_-]{16,256}$/.test(tokenHash)) {
    return Response.json({ error: "invalid" }, { status: 400 });
  }
  const supabase = await authClient();
  if (!supabase) return Response.json({ error: "unavailable" }, { status: 503 });

  const verified = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
  if (verified.error || !verified.data.user) {
    return Response.json({ error: "expired" }, { status: 400 });
  }
  await actor();
  return Response.json(
    { ok: true, next: type === "recovery" ? "/reset-password" : "/app?aviso=hola" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
