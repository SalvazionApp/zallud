import { cookies } from "next/headers";
import { authClient } from "@/lib/auth";
import { safeCareNext } from "@/lib/care-code";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { publicOrigin } from "@/lib/billing-rules";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const limited = rateLimit(`auth:${clientIp(req)}`, 10, 10 * 60 * 1000);
  if (!limited.ok) {
    return Response.json(
      { error: "rate" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }
  const supabase = await authClient();
  if (!supabase) return Response.json({ error: "unavailable" }, { status: 503 });
  const body = await req.json().catch(() => ({}));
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
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origin}/auth/callback`,
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url?.startsWith("https://")) {
    console.error(JSON.stringify({ service: "zallud", route: "auth", code: "google" }));
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
  return Response.json({ url: data.url }, { headers: { "Cache-Control": "no-store" } });
}
