import { authClient } from "@/lib/auth";
import { actor } from "@/lib/companion-id";
import { cleanLoginCode, consumeEmailLoginCode } from "@/lib/email-code";
import { cleanEmail } from "@/lib/plan";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { getSupabase } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Verifica el código de 6 dígitos y abre una sesión persistente en el mismo navegador. */
export async function POST(req: Request) {
  const ip = clientIp(req);
  const limited = rateLimit(`auth-code-verify:${ip}`, 12, 10 * 60 * 1000);
  if (!limited.ok) {
    return Response.json(
      { error: "rate" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }
  const body = await req.json().catch(() => ({}));
  const email = cleanEmail(body?.email);
  const code = cleanLoginCode(body?.code);
  const next = body?.next === "/cuidado" ? "/cuidado" : "/app?aviso=hola";
  if (!email || !code) return Response.json({ error: "invalid_code" }, { status: 400 });

  const consumed = await consumeEmailLoginCode(email, code);
  if (consumed === "unavailable") return Response.json({ error: "unavailable" }, { status: 503 });
  if (consumed !== "ok") return Response.json({ error: "invalid_code" }, { status: 400 });

  const admin = getSupabase();
  const supabase = await authClient();
  if (!admin || !supabase) return Response.json({ error: "unavailable" }, { status: 503 });

  // Si es una persona nueva, crea primero la cuenta ya confirmada (acaba de demostrar acceso a su correo).
  // Si ya existía una cuenta SIN confirmar (alguien pudo registrarla antes con otra contraseña),
  // al confirmarla con el código se anula esa contraseña para evitar un secuestro previo de la cuenta.
  const created = await admin.auth.admin.createUser({ email, email_confirm: true }).catch(() => null);
  const link = await admin.auth.admin.generateLink({ type: "magiclink", email });
  const existedUnconfirmed = Boolean(created?.error) && !link.data?.user?.email_confirmed_at;
  const hashed = link.data?.properties?.hashed_token || "";
  const verifyType = link.data?.properties?.verification_type === "signup" ? "signup" : "magiclink";
  if (link.error || !hashed) {
    console.error(JSON.stringify({ service: "zallud", route: "auth-code", code: "magiclink" }));
    return Response.json({ error: "unavailable" }, { status: 503 });
  }

  const verified = await supabase.auth.verifyOtp({ token_hash: hashed, type: verifyType });
  if (verified.error || !verified.data.user) {
    console.error(JSON.stringify({ service: "zallud", route: "auth-code", code: "verify" }));
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
  if (existedUnconfirmed && verified.data.user.id) {
    const rotated = await admin.auth.admin.updateUserById(verified.data.user.id, {
      password: crypto.randomUUID() + crypto.randomUUID(),
    });
    if (rotated.error) {
      console.error(JSON.stringify({ service: "zallud", route: "auth-code", code: "rotate" }));
      await supabase.auth.signOut().catch(() => undefined);
      return Response.json({ error: "unavailable" }, { status: 503 });
    }
  }
  await actor();
  return Response.json({ ok: true, next }, { headers: { "Cache-Control": "no-store" } });
}
