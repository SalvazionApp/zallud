import type { Access } from "./access";
import { isPremium, sessionSeconds } from "./plan";
import {
  currentCycleSubscription,
  providerSubscriptionStart,
  resolveCycle,
  type CycleSubscription,
} from "./subscription-cycle";
import { accessState, isPaidPlan, type AccessState, type PaidPlanId } from "./plans";
import { getSupabase } from "./supabase";

export type MemoryRow = { id: string; body: string };
export type SavedLine = { role: "user" | "assistant"; text: string };
export type SavedCall = { id: string; startedAt: string; seconds: number; lines: SavedLine[] };

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function log(route: string) {
  console.error(JSON.stringify({ service: "zallud", route, code: "store" }));
}

async function allowed(access: Access): Promise<boolean> {
  const db = getSupabase();
  if (!db) return true;
  const { data, error } = await db
    .from("companions")
    .select("user_id")
    .eq("id", access.id)
    .maybeSingle();
  if (error || !data) return true;
  if (!data.user_id) return true;
  return access.signedIn && data.user_id === access.id;
}

export async function ensureAccount(id: string, email: string) {
  const db = getSupabase();
  if (!db || !UUID.test(id)) return;
  const { error } = await db.from("companions").upsert(
    { id, email, user_id: id, updated_at: new Date().toISOString() },
    { onConflict: "id" },
  );
  if (error) log("account");
  await startTrial(id);
}

/**
 * The 3-day free trial starts when the account is created. Only sets trial_started_at when it is still empty,
 * so later sign-ins never restart it. Needs the billing migration (companions.trial_started_at).
 */
export async function startTrial(id: string, now = Date.now()) {
  const db = getSupabase();
  if (!db || !UUID.test(id)) return;
  const { error } = await db
    .from("companions")
    .update({ trial_started_at: new Date(now).toISOString() })
    .eq("id", id)
    .is("trial_started_at", null);
  if (error) log("trial");
}

export async function loadCompanion(access: Access): Promise<{
  persisted: boolean;
  name: string;
  memories: MemoryRow[];
}> {
  const db = getSupabase();
  if (!db) return { persisted: false, name: "", memories: [] };
  if (!(await allowed(access))) return { persisted: false, name: "", memories: [] };

  const { data: companion, error } = await db
    .from("companions")
    .select("display_name")
    .eq("id", access.id)
    .maybeSingle();
  if (error) {
    log("companion");
    return { persisted: false, name: "", memories: [] };
  }

  const { data: memories, error: memoryError } = await db
    .from("memories")
    .select("id, body")
    .eq("companion_id", access.id)
    .order("created_at", { ascending: true })
    .limit(12);
  if (memoryError) {
    log("memories");
    return { persisted: true, name: companion?.display_name || "", memories: [] };
  }

  return {
    persisted: true,
    name: companion?.display_name || "",
    memories: (memories || []).map((row) => ({ id: String(row.id), body: String(row.body) })),
  };
}

export async function saveName(access: Access, name: string) {
  const db = getSupabase();
  if (!db) return { persisted: false as const };
  if (!(await allowed(access))) return { persisted: false as const };
  const { error } = await db.from("companions").upsert({
    id: access.id,
    display_name: name,
    updated_at: new Date().toISOString(),
    ...(access.signedIn ? { user_id: access.id } : {}),
  });
  if (error) {
    log("companion");
    return { persisted: false as const };
  }
  return { persisted: true as const };
}

async function ensureCompanion(access: Access) {
  const db = getSupabase();
  if (!db) return false;
  if (!(await allowed(access))) return false;
  const { error } = await db.from("companions").upsert(
    { id: access.id, ...(access.signedIn ? { user_id: access.id } : {}) },
    { onConflict: "id", ignoreDuplicates: true },
  );
  if (error) {
    log("companion");
    return false;
  }
  return true;
}

export async function addMemory(access: Access, body: string) {
  const db = getSupabase();
  if (!db) return { persisted: false as const, memory: { id: crypto.randomUUID(), body } };
  if (!(await ensureCompanion(access))) {
    return { persisted: false as const, memory: { id: crypto.randomUUID(), body } };
  }
  const { data, error } = await db
    .from("memories")
    .insert({ companion_id: access.id, body })
    .select("id, body")
    .single();
  if (error || !data) {
    log("memories");
    return { persisted: false as const, memory: { id: crypto.randomUUID(), body } };
  }
  return { persisted: true as const, memory: { id: String(data.id), body: String(data.body) } };
}

export async function removeMemory(access: Access, memoryId: string) {
  const db = getSupabase();
  if (!db) return { persisted: false as const, ok: true as const };
  if (!(await allowed(access))) return { persisted: false as const, ok: false as const };
  const { error } = await db.from("memories").delete().eq("id", memoryId).eq("companion_id", access.id);
  if (error) {
    log("memories");
    return { persisted: true as const, ok: false as const };
  }
  return { persisted: true as const, ok: true as const };
}

export async function startVoiceSession(access: Access, name: string) {
  const db = getSupabase();
  if (!db) return { persisted: false as const, id: null };
  if (name) {
    const saved = await saveName(access, name);
    if (!saved.persisted) return { persisted: false as const, id: null };
  } else if (!(await ensureCompanion(access))) {
    return { persisted: false as const, id: null };
  }
  const { data, error } = await db
    .from("voice_sessions")
    .insert({ companion_id: access.id })
    .select("id")
    .single();
  if (error || !data) {
    log("sessions");
    return { persisted: false as const, id: null };
  }
  return { persisted: true as const, id: String(data.id) };
}

export async function endVoiceSession(access: Access, sessionId: string) {
  const db = getSupabase();
  if (!db) return { ok: true as const };
  if (!(await allowed(access))) return { ok: false as const };
  const { error } = await db
    .from("voice_sessions")
    .update({ ended_at: new Date().toISOString() })
    .eq("id", sessionId)
    .eq("companion_id", access.id);
  if (error) log("sessions");
  return { ok: !error };
}

export async function addTurn(
  access: Access,
  sessionId: string,
  role: "user" | "assistant",
  transcript: string,
) {
  const db = getSupabase();
  if (!db) return { persisted: false as const };
  if (!(await allowed(access))) return { persisted: false as const };
  const { data: session, error: sessionError } = await db
    .from("voice_sessions")
    .select("id")
    .eq("id", sessionId)
    .eq("companion_id", access.id)
    .maybeSingle();
  if (sessionError || !session) {
    log("turns");
    return { persisted: false as const };
  }
  const { error } = await db.from("turns").insert({
    session_id: sessionId,
    companion_id: access.id,
    role,
    transcript,
  });
  if (error) log("turns");
  return { persisted: !error };
}

export type LoadedAccess = {
  state: AccessState;
  usedSeconds: number;
  minutesLeft: number | null;
  promptShown: boolean;
  spokenSeconds: number;
  sessions: number;
};

const PLAN_COLUMNS = "plan, premium_until, trial_started_at, created_at, subscribe_prompt_shown_at";
const PLAN_COLUMNS_LEGACY = "plan, premium_until, created_at";

async function readPlanRow(id: string): Promise<Record<string, unknown> | null> {
  const db = getSupabase();
  if (!db) return null;
  const full = await db.from("companions").select(PLAN_COLUMNS).eq("id", id).maybeSingle();
  if (!full.error) return (full.data as Record<string, unknown> | null) || null;
  // Before the billing migration the new columns do not exist yet.
  const legacy = await db.from("companions").select(PLAN_COLUMNS_LEGACY).eq("id", id).maybeSingle();
  if (legacy.error || !legacy.data) return null;
  return legacy.data as Record<string, unknown>;
}

async function usedSecondsSince(id: string, windowStart: number, now: number): Promise<number> {
  const db = getSupabase();
  if (!db) return 0;
  const { data, error } = await db
    .from("voice_sessions")
    .select("started_at, ended_at")
    .eq("companion_id", id)
    .gte("started_at", new Date(windowStart - 24 * 60 * 60 * 1000).toISOString());
  if (error || !data) return 0;
  return data.reduce(
    (total, row) =>
      total + sessionSeconds(String(row.started_at), row.ended_at ? String(row.ended_at) : null, windowStart, now),
    0,
  );
}

/** Total recorded voice time and number of sessions for this companion. */
async function spokenTotals(id: string, now: number): Promise<{ seconds: number; sessions: number }> {
  const db = getSupabase();
  if (!db) return { seconds: 0, sessions: 0 };
  const { data, error } = await db
    .from("voice_sessions")
    .select("started_at, ended_at")
    .eq("companion_id", id)
    .order("started_at", { ascending: false })
    .limit(200);
  if (error || !data) return { seconds: 0, sessions: 0 };
  const seconds = data.reduce(
    (total, row) =>
      total + sessionSeconds(String(row.started_at), row.ended_at ? String(row.ended_at) : null, 0, now),
    0,
  );
  return { seconds, sessions: data.length };
}

async function paidCycleStart(
  id: string,
  plan: PaidPlanId,
  legacyPremium: boolean,
  row: Record<string, unknown> | null,
  now: number,
): Promise<number> {
  const db = getSupabase();
  let subscription: CycleSubscription | null = null;
  if (db) {
    let rows: CycleSubscription[] = [];
    const full = await db
      .from("subscriptions")
      .select("id, provider, status, plan, current_period_end, paid_through, updated_at")
      .eq("companion_id", id);
    if (!full.error) {
      rows = (full.data || []) as CycleSubscription[];
    } else {
      const legacy = await db
        .from("subscriptions")
        .select("id, provider, status, updated_at")
        .eq("companion_id", id);
      if (legacy.error) log("subscription-cycle");
      rows = ((legacy.data || []) as Omit<CycleSubscription, "plan">[]).map((item) => ({ ...item, plan: null }));
    }
    subscription = currentCycleSubscription(rows, plan, legacyPremium, now);
  }
  const providerStart = subscription ? await providerSubscriptionStart(subscription) : null;
  return resolveCycle({
    providerStart,
    subscription,
    trialStartedAt: row?.trial_started_at,
    createdAt: row?.created_at,
    now,
  });
}

/**
 * Access for the voice route and the account: trial or paid state, and for paid plans the minutes used
 * in the current monthly cycle, counted from the subscription date.
 */
export async function loadAccess(access: Access, now = Date.now()): Promise<LoadedAccess> {
  const db = getSupabase();
  if (!db || !access.signedIn) {
    return {
      state: accessState(null, false, now),
      usedSeconds: 0,
      minutesLeft: null,
      promptShown: true,
      spokenSeconds: 0,
      sessions: 0,
    };
  }
  const row = await readPlanRow(access.id);
  const state = accessState(
    row
      ? {
          plan: row.plan ? String(row.plan) : null,
          premium_until: row.premium_until ? String(row.premium_until) : null,
          trial_started_at: row.trial_started_at ? String(row.trial_started_at) : null,
          created_at: row.created_at ? String(row.created_at) : null,
        }
      : null,
    true,
    now,
  );
  let usedSeconds = 0;
  let minutesLeft: number | null = null;
  if (state.kind === "paid") {
    const cycleStart = await paidCycleStart(access.id, state.plan, Boolean(state.legacyPremium), row, now);
    usedSeconds = await usedSecondsSince(access.id, cycleStart, now);
    minutesLeft = Math.max(0, Math.ceil((state.monthlyMinutes * 60 - usedSeconds) / 60));
  }
  const totals = await spokenTotals(access.id, now);
  return {
    state,
    usedSeconds,
    minutesLeft,
    promptShown: Boolean(row?.subscribe_prompt_shown_at),
    spokenSeconds: totals.seconds,
    sessions: totals.sessions,
  };
}

/** Marks the first-conversation subscribe prompt as shown. Returns true only for the call that set it. */
export async function markPromptShown(id: string, now = Date.now()): Promise<boolean> {
  const db = getSupabase();
  if (!db || !UUID.test(id)) return false;
  const { data, error } = await db
    .from("companions")
    .update({ subscribe_prompt_shown_at: new Date(now).toISOString() })
    .eq("id", id)
    .is("subscribe_prompt_shown_at", null)
    .select("id");
  if (error) {
    log("prompt");
    return false;
  }
  return Array.isArray(data) && data.length > 0;
}

export async function listCalls(access: Access): Promise<SavedCall[]> {
  const db = getSupabase();
  if (!db || !access.signedIn || !(await allowed(access))) return [];
  const { data, error } = await db
    .from("voice_sessions")
    .select("id, started_at, ended_at")
    .eq("companion_id", access.id)
    .order("started_at", { ascending: false })
    .limit(8);
  if (error || !data?.length) return [];
  const ids = data.map((row) => String(row.id));
  const { data: turns, error: turnError } = await db
    .from("turns")
    .select("session_id, role, transcript, created_at")
    .in("session_id", ids)
    .order("created_at", { ascending: true });
  if (turnError) return [];
  const lines = new Map<string, SavedLine[]>();
  for (const turn of turns || []) {
    const role = turn.role === "assistant" ? "assistant" : "user";
    const bucket = lines.get(String(turn.session_id)) || [];
    if (bucket.length < 40) bucket.push({ role, text: String(turn.transcript) });
    lines.set(String(turn.session_id), bucket);
  }
  const now = Date.now();
  return data.map((row) => ({
    id: String(row.id),
    startedAt: String(row.started_at),
    seconds: sessionSeconds(String(row.started_at), row.ended_at ? String(row.ended_at) : null, 0, now),
    lines: lines.get(String(row.id)) || [],
  }));
}

export async function setPlan(id: string, plan: PaidPlanId | null, until: string | null) {
  const db = getSupabase();
  if (!db || !UUID.test(id)) return false;
  const active = Boolean(plan && until);
  const { error } = await db
    .from("companions")
    .update({
      plan: active ? plan : "trial",
      premium_until: active ? until : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) log("billing");
  return !error;
}

export type SubscriptionRecord = {
  id: string;
  companionId: string;
  provider: "stripe" | "mercadopago";
  status: string;
  plan: PaidPlanId | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  /** Mercado Pago: keep the plan until this instant after a user cancellation. */
  paidThrough?: string | null;
};

/** Writes the provider subscription. Falls back to the original columns if the migration is not applied. */
export async function saveSubscription(record: SubscriptionRecord): Promise<boolean> {
  const db = getSupabase();
  if (!db || !record.id || !UUID.test(record.companionId)) return false;
  const base = {
    id: record.id,
    companion_id: record.companionId,
    provider: record.provider,
    status: record.status.slice(0, 40),
    updated_at: new Date().toISOString(),
  };
  const full = await db.from("subscriptions").upsert({
    ...base,
    plan: record.plan,
    current_period_end: record.currentPeriodEnd,
    cancel_at_period_end: record.cancelAtPeriodEnd,
    ...(record.paidThrough !== undefined ? { paid_through: record.paidThrough } : {}),
  });
  if (!full.error) return true;
  const legacy = await db.from("subscriptions").upsert(base);
  if (legacy.error) log("subscription");
  return !legacy.error;
}

export type StoredSubscription = {
  id: string;
  provider: "stripe" | "mercadopago";
  status: string;
  plan: PaidPlanId | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  paidThrough: string | null;
};

/** Subscriptions of this companion that can still be cancelled. */
export async function liveSubscriptions(companionId: string): Promise<StoredSubscription[]> {
  const db = getSupabase();
  if (!db || !UUID.test(companionId)) return [];
  const full = await db
    .from("subscriptions")
    .select("id, provider, status, plan, current_period_end, cancel_at_period_end, paid_through, updated_at")
    .eq("companion_id", companionId)
    .order("updated_at", { ascending: false });
  let rows: Record<string, unknown>[] = (full.data as Record<string, unknown>[] | null) || [];
  if (full.error) {
    const legacy = await db
      .from("subscriptions")
      .select("id, provider, status, updated_at")
      .eq("companion_id", companionId)
      .order("updated_at", { ascending: false });
    rows = (legacy.data as Record<string, unknown>[] | null) || [];
  }
  return rows
    .filter((row) => ["active", "trialing", "authorized", "pending", "paused", "past_due"].includes(String(row.status)))
    .map((row) => ({
      id: String(row.id),
      provider: row.provider === "mercadopago" ? "mercadopago" : "stripe",
      status: String(row.status),
      plan: isPaidPlan(row.plan) ? row.plan : null,
      currentPeriodEnd: row.current_period_end ? String(row.current_period_end) : null,
      cancelAtPeriodEnd: Boolean(row.cancel_at_period_end),
      paidThrough: row.paid_through ? String(row.paid_through) : null,
    }));
}

export async function currentPlanOf(companionId: string): Promise<PaidPlanId | null> {
  const db = getSupabase();
  if (!db || !UUID.test(companionId)) return null;
  const { data } = await db.from("companions").select("plan, premium_until").eq("id", companionId).maybeSingle();
  if (!data || !isPremium(data.premium_until ? String(data.premium_until) : null)) return null;
  if (isPaidPlan(data.plan)) return data.plan;
  return data.plan === "premium" ? "companero" : null;
}

/** Records that the user cancelled, keeping access until the paid period ends. */
export async function markCancelAtPeriodEnd(subscriptionId: string, paidThrough: string | null): Promise<boolean> {
  const db = getSupabase();
  if (!db || !subscriptionId) return false;
  const { error } = await db
    .from("subscriptions")
    .update({ cancel_at_period_end: true, paid_through: paidThrough, updated_at: new Date().toISOString() })
    .eq("id", subscriptionId);
  if (error) log("cancel");
  return !error;
}

/** If the user cancelled this subscription, the instant until which the plan stays active. */
export async function cancelledPaidThrough(companionId: string, subscriptionId: string): Promise<string | null> {
  const db = getSupabase();
  if (!db || !UUID.test(companionId)) return null;
  const { data, error } = await db
    .from("subscriptions")
    .select("cancel_at_period_end, paid_through")
    .eq("id", subscriptionId)
    .eq("companion_id", companionId)
    .maybeSingle();
  if (error || !data || !data.cancel_at_period_end) return null;
  return data.paid_through ? String(data.paid_through) : null;
}

/** Paid-through date stored on the companion. */
export async function premiumUntilOf(companionId: string): Promise<string | null> {
  const db = getSupabase();
  if (!db || !UUID.test(companionId)) return null;
  const { data } = await db.from("companions").select("premium_until").eq("id", companionId).maybeSingle();
  return data?.premium_until ? String(data.premium_until) : null;
}

/** Previous state of a Mercado Pago subscription, read before a cancellation webhook replaces it. */
export async function subscriptionBeforeCancel(companionId: string, subscriptionId: string) {
  const db = getSupabase();
  if (!db || !UUID.test(companionId)) return null;
  const [sub, person] = await Promise.all([
    db.from("subscriptions").select("status, plan, paid_through, cancel_at_period_end").eq("id", subscriptionId).eq("companion_id", companionId).maybeSingle(),
    db.from("companions").select("plan, premium_until").eq("id", companionId).maybeSingle(),
  ]);
  return {
    status: String(sub.data?.status || ""),
    paidThrough: sub.data?.paid_through ? String(sub.data.paid_through) : null,
    premiumUntil: person.data?.premium_until ? String(person.data.premium_until) : null,
    premiumPlan: person.data?.plan ? String(person.data.plan) : null,
  };
}
