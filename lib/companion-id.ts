import { cookies } from "next/headers";
import type { Access } from "./access";
import { currentUser } from "./auth";
import { DEVICE_COOKIE, DEVICE_COOKIE_MAX_AGE, signDeviceId, verifyDeviceCookie } from "./guest-trial";
import { ensureAccount } from "./store";

export type Actor = Access & { email: string; verifiedDevice?: boolean };

/** Lee el id de dispositivo firmado sin emitir uno nuevo (útil para traspaso de prueba a cuenta). */
export async function readVerifiedDeviceId(): Promise<string | null> {
  const jar = await cookies();
  return verifyDeviceCookie(jar.get(DEVICE_COOKIE)?.value);
}

async function anonymousDevice(): Promise<{ id: string; verified: boolean }> {
  const jar = await cookies();
  const existing = verifyDeviceCookie(jar.get(DEVICE_COOKIE)?.value);
  if (existing) return { id: existing, verified: true };

  const id = crypto.randomUUID();
  const signed = signDeviceId(id);
  if (!signed) {
    // Sin secreto de firma en el servidor: nunca emitimos una cookie sin firmar para invitados.
    return { id, verified: false };
  }
  try {
    jar.set(DEVICE_COOKIE, signed, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: DEVICE_COOKIE_MAX_AGE,
    });
  } catch {
    /* En Server Components no se pueden escribir cookies; en Route Handlers sí. */
  }
  return { id, verified: true };
}

export async function actor(): Promise<Actor> {
  const user = await currentUser();
  if (user) {
    await ensureAccount(user.id, user.email);
    return { id: user.id, signedIn: true, email: user.email, verifiedDevice: true };
  }
  const device = await anonymousDevice();
  return { id: device.id, signedIn: false, email: "", verifiedDevice: device.verified };
}
