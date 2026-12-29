import type { Locale } from "./locale";

/** Paid monthly plans defined by Cristian on 29-dic-2026. There is no free plan. */
export const PAID_PLAN_IDS = ["companero", "amigo", "hermano"] as const;
export type PaidPlanId = (typeof PAID_PLAN_IDS)[number];
/** Values stored in companions.plan. "free" and "premium" are legacy values kept for old rows. */
export type StoredPlan = "trial" | PaidPlanId | "free" | "premium";

export const TRIAL_DAYS = 3;
export const TRIAL_MS = TRIAL_DAYS * 24 * 60 * 60 * 1000;
/** First-conversation subscribe prompt, after about 15 minutes of talking. */
export const FIRST_PROMPT_SECONDS = 15 * 60;

export type PaidPlan = {
  id: PaidPlanId;
  usd: number;
  usdCents: number;
  monthlyMinutes: number;
  stripePriceEnv: string;
  mercadoPagoClpEnv: string;
  /** Approved CLP price (29-dic-2026). Used when the env var is empty. */
  mercadoPagoClpDefault: number;
  names: Record<Locale, string>;
};

export const PAID_PLANS: Record<PaidPlanId, PaidPlan> = {
  companero: {
    id: "companero",
    usd: 39,
    usdCents: 3900,
    monthlyMinutes: 240,
    stripePriceEnv: "STRIPE_PRICE_COMPANERO",
    mercadoPagoClpEnv: "MERCADOPAGO_CLP_COMPANERO",
    mercadoPagoClpDefault: 39990,
    names: { es: "Compañero", en: "Partner", fr: "Partner", it: "Partner", pt: "Partner" },
  },
  amigo: {
    id: "amigo",
    usd: 79,
    usdCents: 7900,
    monthlyMinutes: 480,
    stripePriceEnv: "STRIPE_PRICE_AMIGO",
    mercadoPagoClpEnv: "MERCADOPAGO_CLP_AMIGO",
    mercadoPagoClpDefault: 80990,
    names: { es: "Amigo", en: "Friend", fr: "Friend", it: "Friend", pt: "Friend" },
  },
  hermano: {
    id: "hermano",
    usd: 119,
    usdCents: 11900,
    monthlyMinutes: 720,
    stripePriceEnv: "STRIPE_PRICE_HERMANO",
    mercadoPagoClpEnv: "MERCADOPAGO_CLP_HERMANO",
    mercadoPagoClpDefault: 120990,
    names: { es: "Hermano", en: "Brother", fr: "Brother", it: "Brother", pt: "Brother" },
  },
};

export function isPaidPlan(value: unknown): value is PaidPlanId {
  return typeof value === "string" && (PAID_PLAN_IDS as readonly string[]).includes(value);
}

export function planName(id: PaidPlanId, locale: Locale): string {
  return PAID_PLANS[id].names[locale] || PAID_PLANS[id].names.en;
}

export function stripePriceFor(id: PaidPlanId, env: Record<string, string | undefined> = process.env): string {
  return env[PAID_PLANS[id].stripePriceEnv]?.trim() || "";
}

/** Maps a Stripe price id back to a plan, using the three price env vars. */
export function planForStripePrice(priceId: unknown, env: Record<string, string | undefined> = process.env): PaidPlanId | null {
  if (typeof priceId !== "string" || !priceId) return null;
  for (const id of PAID_PLAN_IDS) {
    if (stripePriceFor(id, env) === priceId) return id;
  }
  return null;
}

export function mercadoPagoClpFor(id: PaidPlanId, env: Record<string, string | undefined> = process.env): number | null {
  const raw = env[PAID_PLANS[id].mercadoPagoClpEnv]?.trim();
  const amount = raw ? Number(raw) : PAID_PLANS[id].mercadoPagoClpDefault;
  if (!Number.isInteger(amount) || amount <= 0 || amount > 10_000_000) return null;
  return amount;
}

export type PaymentAvailability = { stripe: boolean; mercadopago: boolean };

/** A provider is offered only with both its key and its webhook secret, so a payment always activates the plan. */
export function paymentAvailability(env: Record<string, string | undefined> = process.env): PaymentAvailability {
  const has = (name: string) => Boolean(env[name]?.trim());
  return {
    stripe: has("STRIPE_SECRET_KEY") && has("STRIPE_WEBHOOK_SECRET") && PAID_PLAN_IDS.every((id) => Boolean(stripePriceFor(id, env))),
    mercadopago: has("MERCADOPAGO_ACCESS_TOKEN") && has("MERCADOPAGO_WEBHOOK_SECRET"),
  };
}

export function trialEndsAt(trialStartedAt: string | null | undefined): number | null {
  if (!trialStartedAt) return null;
  const start = Date.parse(trialStartedAt);
  if (!Number.isFinite(start)) return null;
  return start + TRIAL_MS;
}

export type AccessState =
  | { kind: "anonymous" }
  | { kind: "trial"; endsAt: number; daysLeft: number }
  | { kind: "trial_ended"; endedAt: number }
  | { kind: "paid"; plan: PaidPlanId; until: number | null; monthlyMinutes: number; legacyPremium?: boolean };

export type PlanRow = {
  plan?: string | null;
  premium_until?: string | null;
  trial_started_at?: string | null;
  created_at?: string | null;
};

/**
 * Decides what a signed-in account may do.
 * - A paid plan counts while premium_until is in the future.
 * - Legacy "premium" rows (old 19 USD plan) keep access until premium_until and get the Compañero quota.
 * - Otherwise the 3-day trial counts from trial_started_at (or created_at for rows created before the column existed).
 */
export function accessState(row: PlanRow | null, signedIn: boolean, now = Date.now()): AccessState {
  if (!signedIn) return { kind: "anonymous" };
  const until = row?.premium_until ? Date.parse(row.premium_until) : Number.NaN;
  const paidActive = Number.isFinite(until) && until > now;
  if (paidActive && isPaidPlan(row?.plan)) {
    const plan = row!.plan as PaidPlanId;
    return { kind: "paid", plan, until, monthlyMinutes: PAID_PLANS[plan].monthlyMinutes };
  }
  if (paidActive && row?.plan === "premium") {
    return { kind: "paid", plan: "companero", until, monthlyMinutes: PAID_PLANS.companero.monthlyMinutes, legacyPremium: true };
  }
  const startSource = row?.trial_started_at || row?.created_at || null;
  const ends = trialEndsAt(startSource);
  if (ends === null) {
    // No row yet: the account was just created, so the trial starts now.
    return { kind: "trial", endsAt: now + TRIAL_MS, daysLeft: TRIAL_DAYS };
  }
  if (ends > now) {
    return { kind: "trial", endsAt: ends, daysLeft: Math.max(1, Math.ceil((ends - now) / (24 * 60 * 60 * 1000))) };
  }
  return { kind: "trial_ended", endedAt: ends };
}

export function minutesFromSeconds(quotaSeconds: number, usedSeconds: number): number {
  return Math.max(0, Math.ceil((quotaSeconds - usedSeconds) / 60));
}
