import { authClient } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const supabase = await authClient();
  if (supabase) await supabase.auth.signOut();
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
