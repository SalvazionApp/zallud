import { cookies } from "next/headers";
import { authClient } from "@/lib/auth";
import { safeCareNext } from "@/lib/care-code";
import { actor } from "@/lib/companion-id";
import { afterGoogleSignIn, cleanIdToken, cleanNonce, sameOriginRequest } from "@/lib/google-gis";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

// Canjea el ID token de Google Identity Services por la sesión de Supabase en el servidor.
// Las cookies de sesión, la creación de la cuenta (actor) y el destino son los mismos que en /auth/callback.
export async function POST(req: Request) {
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (
    !sameOriginRequest(req.headers.get("origin"), host) ||
    !(req.headers.get("content-type") || "").toLowerCase().startsWith("application/json")
  ) {
    return Response.json({ error: "origin" }, { status: 403, headers: NO_STORE });
  }
  const limited = rateLimit(`auth:${clientIp(req)}`, 10, 10 * 60 * 1000);
  if (!limited.ok) {
    return Response.json(
      { error: "rate" },
      { status: 429, headers: { ...NO_STORE, "Retry-After": String(limited.retryAfterSec) } },
    );
  }
  const body = await req.json().catch(() => ({}));
  const token = cleanIdToken(body?.token);
  const nonce = cleanNonce(body?.nonce);
  if (!token || !nonce) return Response.json({ error: "credentials" }, { status: 400, headers: NO_STORE });
  const next = safeCareNext(body?.next);

  const supabase = await authClient();
  if (!supabase) return Response.json({ error: "unavailable" }, { status: 503, headers: NO_STORE });

  const { data, error } = await supabase.auth.signInWithIdToken({ provider: "google", token, nonce });
  if (error || !data.session) {
    console.error(JSON.stringify({ service: "zallud", route: "auth", code: "google_id_token", status: error?.status ?? 0 }));
    return Response.json({ error: "credentials" }, { status: 401, headers: NO_STORE });
  }
  const jar = await cookies();
  jar.set("zallud_next", "", { path: "/", maxAge: 0 });
  await actor();
  return Response.json({ next: afterGoogleSignIn(next) }, { headers: NO_STORE });
}
