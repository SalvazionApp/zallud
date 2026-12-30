import assert from "node:assert/strict";
import test from "node:test";
import {
  currentCycleSubscription,
  resolveCycle,
  subscriptionCycleStart,
  type CycleSubscription,
} from "../lib/subscription-cycle";
import { loadAccess } from "../lib/store";
import { PAID_PLANS, type PaidPlanId } from "../lib/plans";
import { CONSENT_COPY } from "../lib/consent-copy";
import { careCopy } from "../lib/care-copy";
import { CONSENT_VERSION } from "../lib/consent";
import { buildInstructions } from "../lib/voice-session";
import { sessionSeconds } from "../lib/plan";

const ms = (s: string) => Date.parse(s);
const iso = (n: number) => new Date(n).toISOString();
const cycle = (anchor: string, now: string, actual = true) =>
  iso(subscriptionCycleStart(ms(anchor), ms(now), actual));

test("monthly minutes start on the subscription date and renew on that day", () => {
  const anchor = "2026-11-15T14:30:00.000Z";
  assert.equal(cycle(anchor, "2026-11-15T14:30:00.000Z"), anchor);
  assert.equal(cycle(anchor, "2026-12-01T00:00:00.000Z"), anchor);
  assert.equal(cycle(anchor, "2026-12-15T14:29:59.999Z"), anchor);
  assert.equal(cycle(anchor, "2026-12-15T14:30:00.000Z"), "2026-12-15T14:30:00.000Z");
  assert.equal(cycle(anchor, "2027-01-02T00:00:00.000Z"), "2026-12-15T14:30:00.000Z");
  assert.equal(cycle(anchor, "2026-11-15T14:00:00.000Z"), anchor);
});

test("subscriptions on the 29th, 30th and 31st clamp to month end and recover the original day", () => {
  assert.equal(cycle("2027-01-31T10:00:00.000Z", "2027-02-28T10:00:00.000Z"), "2027-02-28T10:00:00.000Z");
  assert.equal(cycle("2027-01-31T10:00:00.000Z", "2027-03-01T00:00:00.000Z"), "2027-02-28T10:00:00.000Z");
  assert.equal(cycle("2027-01-31T10:00:00.000Z", "2027-03-31T10:00:00.000Z"), "2027-03-31T10:00:00.000Z");
  assert.equal(cycle("2028-01-31T10:00:00.000Z", "2028-02-29T11:00:00.000Z"), "2028-02-29T10:00:00.000Z");
  assert.equal(cycle("2028-01-29T10:00:00.000Z", "2028-02-29T10:00:00.000Z"), "2028-02-29T10:00:00.000Z");
  assert.equal(cycle("2027-01-29T10:00:00.000Z", "2027-02-28T10:00:00.000Z"), "2027-02-28T10:00:00.000Z");
  assert.equal(cycle("2027-01-30T10:00:00.000Z", "2027-04-30T10:00:00.000Z"), "2027-04-30T10:00:00.000Z");
  assert.equal(cycle("2027-01-30T10:00:00.000Z", "2027-03-29T10:00:00.000Z"), "2027-02-28T10:00:00.000Z");
  assert.equal(cycle("2027-01-10T10:00:00.000Z", "2026-12-20T10:00:00.000Z", false), "2026-12-10T10:00:00.000Z");
});

function sub(overrides: Partial<CycleSubscription> = {}): CycleSubscription {
  return {
    id: "sub_one",
    provider: "stripe",
    status: "active",
    plan: "amigo",
    current_period_end: "2027-03-15T12:00:00.000Z",
    paid_through: null,
    updated_at: "2027-01-15T12:00:00.000Z",
    ...overrides,
  };
}

test("the active subscription wins over pending or cancelled subscriptions", () => {
  const now = ms("2027-02-20T00:00:00.000Z");
  const active = sub();
  const pending = sub({ id: "pending", provider: "mercadopago", status: "pending", updated_at: "2027-02-19T00:00:00.000Z" });
  const old = sub({ id: "old", status: "canceled", current_period_end: "2027-01-01T00:00:00.000Z" });
  assert.equal(currentCycleSubscription([pending, old, active], "amigo", false, now)?.id, active.id);
  const cancelled = sub({ id: "mp", provider: "mercadopago", status: "cancelled", paid_through: "2027-03-15T12:00:00.000Z" });
  assert.equal(currentCycleSubscription([cancelled], "amigo", false, now)?.id, "mp");
});

test("stored renewal dates and account dates provide fallbacks", () => {
  const now = ms("2027-02-20T00:00:00.000Z");
  const account = { trialStartedAt: "2027-01-03T08:00:00.000Z", createdAt: "2027-01-02T08:00:00.000Z", now };
  assert.equal(iso(resolveCycle({ ...account, providerStart: null, subscription: sub() })), "2027-02-15T12:00:00.000Z");
  assert.equal(iso(resolveCycle({ ...account, providerStart: null, subscription: sub({ current_period_end: null, paid_through: "2027-03-15T12:00:00.000Z" }) })), "2027-02-15T12:00:00.000Z");
  assert.equal(iso(resolveCycle({ ...account, providerStart: null, subscription: null })), "2027-02-03T08:00:00.000Z");
  assert.equal(iso(resolveCycle({ ...account, trialStartedAt: null, providerStart: null, subscription: null })), "2027-02-02T08:00:00.000Z");
});

test("usage across a cycle boundary counts only the new cycle", () => {
  const start = ms("2027-02-15T12:00:00.000Z");
  assert.equal(sessionSeconds("2027-02-15T11:59:00.000Z", "2027-02-15T12:02:00.000Z", start, ms("2027-02-15T13:00:00.000Z")), 120);
  assert.equal(sessionSeconds("2027-02-14T11:00:00.000Z", "2027-02-14T12:00:00.000Z", start, ms("2027-02-15T13:00:00.000Z")), 0);
});

test("stored usage and remaining minutes follow Stripe and Mercado Pago while trials stay unchanged", async () => {
  const originalFetch = globalThis.fetch;
  const names = ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "STRIPE_SECRET_KEY", "MERCADOPAGO_ACCESS_TOKEN"] as const;
  const originalEnv = names.map((name) => process.env[name]);
  Object.assign(process.env, {
    NEXT_PUBLIC_SUPABASE_URL: "https://database.example.test",
    SUPABASE_SERVICE_ROLE_KEY: "test-service-key",
    STRIPE_SECRET_KEY: "test-stripe-key",
    MERCADOPAGO_ACCESS_TOKEN: "test-mp-key",
  });
  const id = "11111111-1111-4111-8111-111111111111";
  let companion: Record<string, unknown> = {
    id, user_id: id, plan: "amigo",
    premium_until: "2027-06-01T00:00:00.000Z",
    trial_started_at: "2027-01-03T08:00:00.000Z",
    created_at: "2027-01-03T08:00:00.000Z",
    subscribe_prompt_shown_at: null,
  };
  let subscriptions: CycleSubscription[] = [];
  let providerFails = false;
  let providerCalls = 0;
  const sessions = [
    { started_at: "2027-02-02T10:00:00.000Z", ended_at: "2027-02-02T10:10:00.000Z" },
    { started_at: "2027-02-16T10:00:00.000Z", ended_at: "2027-02-16T10:05:00.000Z" },
    { started_at: "2027-03-16T10:00:00.000Z", ended_at: "2027-03-16T10:02:00.000Z" },
  ];
  const windows: string[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    const headers = new Headers(init?.headers || (input instanceof Request ? input.headers : undefined));
    const json = (data: unknown, status = 200) =>
      new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
    if (url.hostname === "api.stripe.com" || url.hostname === "api.mercadopago.com") {
      providerCalls++;
      assert.equal(init?.method || "GET", "GET");
      if (providerFails) return json({ error: "unavailable" }, 503);
      if (url.hostname === "api.stripe.com") return json({ start_date: ms("2027-01-15T12:00:00.000Z") / 1000 });
      return json({ date_created: "2027-01-15T12:00:00.000Z", next_payment_date: "2027-03-15T12:00:00.000Z" });
    }
    if (url.hostname !== "database.example.test") throw new Error("Unexpected request: " + url.hostname);
    const table = url.pathname.split("/").pop();
    if (table === "companions") {
      return json(headers.get("accept")?.includes("vnd.pgrst.object") ? companion : [companion]);
    }
    if (table === "subscriptions") return json(subscriptions);
    if (table === "voice_sessions") {
      const filter = url.searchParams.get("started_at");
      if (filter?.startsWith("gte.")) windows.push(filter.slice(4));
      return json(filter?.startsWith("gte.")
        ? sessions.filter((s) => ms(s.started_at) >= ms(filter.slice(4)))
        : sessions);
    }
    throw new Error("Unexpected table " + table);
  }) as typeof fetch;

  try {
    const access = { id, signedIn: true };
    const quota = PAID_PLANS["amigo" as PaidPlanId].monthlyMinutes;
    const feb = ms("2027-02-20T00:00:00.000Z");

    subscriptions = [sub({ id: "stripe_integration" })];
    let loaded = await loadAccess(access, feb);
    assert.equal(loaded.usedSeconds, 5 * 60);
    assert.equal(loaded.minutesLeft, quota - 5);
    assert.equal(windows.at(-1), "2027-02-14T12:00:00.000Z");

    subscriptions = [sub({ id: "mp_integration", provider: "mercadopago", status: "authorized" })];
    loaded = await loadAccess(access, feb);
    assert.equal(loaded.usedSeconds, 5 * 60);

    const march = await loadAccess(access, ms("2027-03-20T00:00:00.000Z"));
    assert.equal(march.usedSeconds, 2 * 60);
    assert.equal(march.minutesLeft, quota - 2);

    providerFails = true;
    subscriptions = [sub({ id: "stripe_unavailable" })];
    loaded = await loadAccess(access, feb);
    assert.equal(loaded.usedSeconds, 5 * 60);

    subscriptions = [];
    loaded = await loadAccess(access, feb);
    assert.equal(windows.at(-1), "2027-02-02T08:00:00.000Z");

    const callsBeforeTrial = providerCalls;
    companion = { ...companion, plan: "trial", premium_until: null };
    const trial = await loadAccess(access, ms("2027-01-05T08:00:00.000Z"));
    assert.equal(trial.state.kind, "trial");
    assert.equal(trial.usedSeconds, 0);
    assert.equal(trial.minutesLeft, null);
    const ended = await loadAccess(access, ms("2027-01-06T08:00:00.000Z"));
    assert.equal(ended.state.kind, "trial_ended");
    assert.equal(providerCalls, callsBeforeTrial);
  } finally {
    globalThis.fetch = originalFetch;
    names.forEach((name, i) => {
      if (originalEnv[i] === undefined) delete process.env[name];
      else process.env[name] = originalEnv[i];
    });
  }
});

test("emergency guidance uses 911 or the local emergency number in all five languages", () => {
  const locales = ["es", "en", "fr", "it", "pt"] as const;
  for (const locale of locales) {
    const texts = [
      CONSENT_COPY[locale].emergency,
      careCopy[locale].emergency,
      buildInstructions("Rosa", [], undefined, locale),
    ];
    for (const text of texts) {
      assert.match(text, /\b911\b/, locale);
      assert.doesNotMatch(text, /\b(131|132|133)\b/, locale);
    }
  }
  assert.equal(CONSENT_VERSION, "2026-12-30");
});
