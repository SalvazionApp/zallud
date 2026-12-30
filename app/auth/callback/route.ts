import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { authClient } from "@/lib/auth";
import { publicOrigin } from "@/lib/billing-rules";
import { safeCareNext } from "@/lib/care-code";
import { actor } from "@/lib/companion-id";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const jar = await cookies();
  const next = safeCareNext(jar.get("zallud_next")?.value);
  jar.set("zallud_next", "", { path: "/", maxAge: 0 });
  const home = new URL(next, publicOrigin(req.headers.get("x-forwarded-host") || req.headers.get("host")));
  if (!code) {
    home.searchParams.set("aviso", "entrar");
    return NextResponse.redirect(home);
  }
  const supabase = await authClient();
  if (!supabase) {
    home.searchParams.set("aviso", "entrar");
    return NextResponse.redirect(home);
  }
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    home.searchParams.set("aviso", "entrar");
    return NextResponse.redirect(home);
  }
  await actor();
  if (next === "/") {
    home.pathname = "/app";
    home.searchParams.set("aviso", "hola");
  }
  return NextResponse.redirect(home);
}
