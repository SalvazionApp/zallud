import { cookies } from "next/headers";
import type { Access } from "./access";
import { currentUser } from "./auth";
import { ensureAccount } from "./store";

const COOKIE = "zallud_companion";
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type Actor = Access & { email: string };

async function anonymousId(): Promise<string> {
  const jar = await cookies();
  const current = jar.get(COOKIE)?.value || "";
  if (UUID.test(current)) return current;
  const id = crypto.randomUUID();
  jar.set(COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 400,
  });
  return id;
}

export async function actor(): Promise<Actor> {
  const user = await currentUser();
  if (user) {
    await ensureAccount(user.id, user.email);
    return { id: user.id, signedIn: true, email: user.email };
  }
  return { id: await anonymousId(), signedIn: false, email: "" };
}
