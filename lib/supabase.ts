import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let loggedMissing = false;

export function getSupabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
  if (!url || !key) {
    if (!loggedMissing) {
      loggedMissing = true;
      console.error(
        JSON.stringify({ service: "zallud", code: "supabase_unconfigured" }),
      );
    }
    return null;
  }
  return createClient(url, key, { auth: { persistSession: false } });
}
