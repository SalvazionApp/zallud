import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cleanEmail } from "./plan";

type CookieToSet = { name: string; value: string; options: CookieOptions };

const PERSISTENT_MAX_AGE = 60 * 60 * 24 * 400;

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
          for (const cookie of cookiesToSet) {
            const clearing = cookie.options?.maxAge === 0 || cookie.value === "";
            jar.set(cookie.name, cookie.value, {
              ...cookie.options,
              sameSite: cookie.options?.sameSite ?? "lax",
              secure: cookie.options?.secure ?? process.env.NODE_ENV === "production",
              ...(clearing ? {} : { maxAge: cookie.options?.maxAge ?? PERSISTENT_MAX_AGE }),
            });
          }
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
