import { createHmac, timingSafeEqual } from "node:crypto";
import { getSupabase } from "./supabase";

export const DEVICE_COOKIE = "zallud_device";
export const DEVICE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
export const DEFAULT_GUEST_SECONDS = 300;
export const DEFAULT_GUEST_DAILY_CAP = 100;
export const DEFAULT_GUEST_IP_DAILY_CAP = 3;

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function signingSecret(env: Record<string, string | undefined> = process.env): string {
  return env.GUEST_COOKIE_SECRET?.trim() || env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
}

function derivedKey(purpose: string, env: Record<string, string | undefined> = process.env): Buffer | null {
  const secret = signingSecret(env);
  if (!secret) return null;
  return createHmac("sha256", secret).update(purpose).digest();
}

export function signDeviceId(deviceId: string, env: Record<string, string | undefined> = process.env): string | null {
  if (!UUID.test(deviceId)) return null;
  const key = derivedKey("zallud-guest-device-v1", env);
  if (!key) return null;
  const sig = createHmac("sha256", key).update(deviceId).digest("base64url");
  return `${deviceId}.${sig}`;
}

export function verifyDeviceCookie(
  raw: string | undefined | null,
  env: Record<string, string | undefined> = process.env,
): string | null {
  if (!raw || typeof raw !== "string") return null;
  const dot = raw.indexOf(".");
  if (dot <= 0 || dot !== raw.lastIndexOf(".")) return null;
  const id = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  if (!UUID.test(id) || !/^[A-Za-z0-9_-]{32,64}$/.test(sig)) return null;
  const expected = signDeviceId(id, env);
  if (!expected) return null;
  const expectedSig = expected.slice(expected.indexOf(".") + 1);
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return id;
}

export function hashClientIp(ip: string, env: Record<string, string | undefined> = process.env): string | null {
  const key = derivedKey("zallud-guest-ip-v1", env);
  if (!key) return null;
  const clean = (ip || "unknown").trim().slice(0, 128) || "unknown";
  return createHmac("sha256", key).update(clean).digest("hex");
}

function parsePositiveInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  const n = Number.parseInt((raw || "").trim(), 10);
  if (!Number.isFinite(n) || n < min) return fallback;
  return Math.min(n, max);
}

export function guestLimitsFromEnv(env: Record<string, string | undefined> = process.env) {
  return {
    durationSeconds: parsePositiveInt(env.GUEST_TRIAL_SECONDS, DEFAULT_GUEST_SECONDS, 60, 300),
    dailyCap: parsePositiveInt(env.GUEST_DAILY_CAP, DEFAULT_GUEST_DAILY_CAP, 1, 10000),
    ipCap: parsePositiveInt(env.GUEST_IP_DAILY_CAP, DEFAULT_GUEST_IP_DAILY_CAP, 1, 50),
  };
}

export type GuestClaimResult =
  | { status: "ok"; remainingSeconds: number; expiresAt: number; reused: boolean }
  | { status: "used" }
  | { status: "cap"; reason: "global" | "ip" }
  | { status: "unavailable" };

/**
 * Reclamo atómico en base de datos para la prueba de 5 minutos sin cuenta.
 * Si el limitador o la base de datos no responden, falla cerrado ("unavailable").
 */
export async function claimGuestTrial(
  deviceId: string,
  ip: string,
  env: Record<string, string | undefined> = process.env,
): Promise<GuestClaimResult> {
  if (!UUID.test(deviceId)) return { status: "unavailable" };
  const ipHash = hashClientIp(ip, env);
  const db = getSupabase();
  if (!ipHash || !db) return { status: "unavailable" };

  const { dailyCap, ipCap, durationSeconds } = guestLimitsFromEnv(env);
  const { data, error } = await db.rpc("claim_guest_trial", {
    p_device_id: deviceId,
    p_ip_hash: ipHash,
    p_daily_cap: dailyCap,
    p_ip_cap: ipCap,
    p_duration_seconds: durationSeconds,
  });

  if (error || !data || typeof data !== "object") {
    console.error(JSON.stringify({ service: "zallud", route: "guest-trial", code: "limiter_unavailable" }));
    return { status: "unavailable" };
  }

  const record = data as Record<string, unknown>;
  if (record.status === "ok") {
    const remaining = Number(record.remaining_seconds);
    const expiresAt = Number(record.expires_at);
    if (!Number.isFinite(remaining) || remaining <= 0 || !Number.isFinite(expiresAt)) {
      return { status: "unavailable" };
    }
    return {
      status: "ok",
      remainingSeconds: Math.min(remaining, durationSeconds),
      expiresAt,
      reused: Boolean(record.reused),
    };
  }
  if (record.status === "used") return { status: "used" };
  if (record.status === "cap") {
    return { status: "cap", reason: record.reason === "ip" ? "ip" : "global" };
  }
  return { status: "unavailable" };
}

export type GuestHandoffSummary = {
  available: boolean;
  hasName: boolean;
  memoryCount: number;
  sessionCount: number;
};

/** Revisa si este dispositivo tiene datos de prueba sin cuenta listos para traspasar a la nueva cuenta. */
export async function inspectGuestHandoff(deviceId: string, userId: string): Promise<GuestHandoffSummary> {
  const empty: GuestHandoffSummary = { available: false, hasName: false, memoryCount: 0, sessionCount: 0 };
  if (!UUID.test(deviceId) || !UUID.test(userId) || deviceId === userId) return empty;
  const db = getSupabase();
  if (!db) return empty;

  const { data: trial } = await db
    .from("guest_trials")
    .select("device_id, handoff_user_id")
    .eq("device_id", deviceId)
    .maybeSingle();
  if (!trial || trial.handoff_user_id) return empty;
  if (!(await accountCreatedForTrial(db, deviceId, userId))) return empty;

  const [companion, memories, sessions] = await Promise.all([
    db.from("companions").select("display_name, user_id").eq("id", deviceId).maybeSingle(),
    db.from("memories").select("id", { count: "exact", head: true }).eq("companion_id", deviceId),
    db.from("voice_sessions").select("id", { count: "exact", head: true }).eq("companion_id", deviceId),
  ]);

  if (!companion.data || companion.data.user_id) return empty;
  const hasName = Boolean(String(companion.data.display_name || "").trim());
  const memoryCount = memories.count ?? 0;
  const sessionCount = sessions.count ?? 0;
  if (!hasName && memoryCount === 0 && sessionCount === 0) return empty;

  return { available: true, hasName, memoryCount, sessionCount };
}

/**
 * Traspasa (o descarta) los datos de la prueba sin cuenta de este dispositivo a la cuenta del usuario.
 * Se ejecuta una sola vez por dispositivo y solo con permiso explícito del usuario.
 */
export async function applyGuestHandoff(
  deviceId: string,
  userId: string,
  action: "move" | "discard",
): Promise<{ ok: boolean; moved?: boolean }> {
  if (!UUID.test(deviceId) || !UUID.test(userId) || deviceId === userId) return { ok: false };
  const db = getSupabase();
  if (!db) return { ok: false };

  // Reclama de forma atómica el traspaso (solo una vez por dispositivo).
  const { data: claimed, error: claimError } = await db
    .from("guest_trials")
    .update({ handoff_user_id: userId, handoff_at: new Date().toISOString() })
    .eq("device_id", deviceId)
    .is("handoff_user_id", null)
    .select("device_id");
  if (claimError || !claimed?.length) return { ok: false };
  if (action === "move" && !(await accountCreatedForTrial(db, deviceId, userId))) {
    // La cuenta ya existía antes de la prueba: no se traspasan datos; se descartan.
    await db.from("companions").delete().eq("id", deviceId).is("user_id", null);
    return { ok: true, moved: false };
  }

  const { data: guest } = await db
    .from("companions")
    .select("display_name, user_id")
    .eq("id", deviceId)
    .maybeSingle();

  if (!guest || guest.user_id) return { ok: true, moved: false };

  if (action === "move") {
    const guestName = String(guest.display_name || "").trim();
    if (guestName) {
      const { data: target } = await db.from("companions").select("display_name").eq("id", userId).maybeSingle();
      if (!String(target?.display_name || "").trim()) {
        await db.from("companions").update({ display_name: guestName, updated_at: new Date().toISOString() }).eq("id", userId);
      }
    }
    await Promise.all([
      db.from("memories").update({ companion_id: userId }).eq("companion_id", deviceId),
      db.from("voice_sessions").update({ companion_id: userId }).eq("companion_id", deviceId),
      db.from("turns").update({ companion_id: userId }).eq("companion_id", deviceId),
    ]);
  }

  // Borra la fila anónima (y por cascada cualquier resto no traspasado, incluido el consentimiento de invitado).
  await db.from("companions").delete().eq("id", deviceId).is("user_id", null);
  return { ok: true, moved: action === "move" };
}

/** Libera un reclamo de prueba sin cuenta si no se pudo emitir el token de voz. Falla en silencio si la BD no responde. */
export async function releaseGuestTrial(deviceId: string, reused: boolean): Promise<void> {
  if (!UUID.test(deviceId)) return;
  const db = getSupabase();
  if (!db) return;
  const { error } = await db.rpc("release_guest_trial", { p_device_id: deviceId, p_reused: reused });
  if (error) console.error(JSON.stringify({ service: "zallud", route: "guest-trial", code: "release_failed" }));
}

/** Solo una cuenta creada durante o después de la prueba sin cuenta de este dispositivo puede recibir sus datos. */
async function accountCreatedForTrial(
  db: NonNullable<ReturnType<typeof getSupabase>>,
  deviceId: string,
  userId: string,
): Promise<boolean> {
  const [{ data: trial }, user] = await Promise.all([
    db.from("guest_trials").select("started_at").eq("device_id", deviceId).maybeSingle(),
    db.auth.admin.getUserById(userId),
  ]);
  const started = Date.parse(String(trial?.started_at || ""));
  const created = Date.parse(String(user.data?.user?.created_at || ""));
  if (!Number.isFinite(started) || !Number.isFinite(created)) return false;
  return created >= started - 60_000;
}
