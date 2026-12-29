import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cleanEmail } from "./plan";

type CookieToSet = { name: string; value: string; options: CookieOptions };

export async function authClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "";
  if (!url || !anon) return null;
  const jar = await cookies();
  return createServerClient(url, anon, {
    cookies: {
      getAll() {
        return jar.getAll();
      },
      setAll(cookiesToSet: CookieToSet[]) {
        try {
          for (const cookie of cookiesToSet) jar.set(cookie.name, cookie.value, cookie.options);
        } catch {
          /* A Server Component cannot write cookies. Route handlers can. */
        }
      },
    },
  });
}

export async function currentUser(): Promise<{ id: string; email: string } | null> {
  const supabase = await authClient();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return { id: data.user.id, email: cleanEmail(data.user.email) };
}
