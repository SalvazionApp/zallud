import { cookies } from "next/headers";
import { authClient } from "@/lib/auth";
import { safeCareNext } from "@/lib/care-code";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { publicOrigin } from "@/lib/billing-rules";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Inicio de sesión social vía Supabase (mismo flujo que /api/auth/google).
// Solo proveedores de esta lista; cualquier otro se rechaza con 400.
// "x" = X / Twitter (OAuth 2.0); sin scopes propios: aplican los de Supabase por defecto.
const PROVIDERS = ["google", "facebook", "azure", "x"] as const;
type Provider = (typeof PROVIDERS)[number];

function isProvider(value: unknown): value is Provider {
  return typeof value === "string" && (PROVIDERS as readonly string[]).includes(value);
}

export async function POST(req: Request) {
  const limited = rateLimit(`auth:${clientIp(req)}`, 10, 10 * 60 * 1000);
  if (!limited.ok) {
    return Response.json(
      { error: "rate" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }
  const body = await req.json().catch(() => ({}));
  const provider: unknown = body?.provider;
  if (!isProvider(provider)) {
    return Response.json({ error: "provider" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  const supabase = await authClient();
  if (!supabase) return Response.json({ error: "unavailable" }, { status: 503 });
  const next = safeCareNext(body?.next);
  const jar = await cookies();
  jar.set("zallud_next", next, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 10,
  });
  const origin = publicOrigin(req.headers.get("x-forwarded-host") || req.headers.get("host"));
  const options: { redirectTo: string; scopes?: string; queryParams?: Record<string, string> } = {
    redirectTo: `${origin}/auth/callback`,
  };
  if (provider === "google") options.queryParams = { prompt: "select_account" };
  if (provider === "azure") options.scopes = "email openid profile";
  const { data, error } = await supabase.auth.signInWithOAuth({ provider, options });
  if (error || !data.url?.startsWith("https://")) {
    console.error(JSON.stringify({ service: "zallud", route: "auth", code: provider }));
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
  return Response.json({ url: data.url }, { headers: { "Cache-Control": "no-store" } });
}
