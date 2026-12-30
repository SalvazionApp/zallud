export type CycleSubscription = {
  id: string;
  provider: string;
  status: string;
  plan: string | null;
  current_period_end?: string | null;
  paid_through?: string | null;
  updated_at?: string | null;
};

export function timeOf(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string" || !value) return null;
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : null;
}

/** Same day and time of month in UTC, clamped to the last day of shorter months. */
function monthlyPoint(anchor: number, year: number, month: number): number {
  const a = new Date(anchor);
  const first = new Date(Date.UTC(year, month, 1));
  const y = first.getUTCFullYear();
  const m = first.getUTCMonth();
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return Date.UTC(y, m, Math.min(a.getUTCDate(), last), a.getUTCHours(), a.getUTCMinutes(), a.getUTCSeconds(), a.getUTCMilliseconds());
}

/**
 * Start of the monthly cycle containing now. Each cycle is computed from the original anchor,
 * so January 31 -> February 28/29 -> March 31. A renewal date may be used as a future anchor.
 */
export function subscriptionCycleStart(anchor: number, now: number, actualStart = true): number {
  if (actualStart && now < anchor) return anchor;
  const date = new Date(now);
  let start = monthlyPoint(anchor, date.getUTCFullYear(), date.getUTCMonth());
  if (start > now) start = monthlyPoint(anchor, date.getUTCFullYear(), date.getUTCMonth() - 1);
  return actualStart ? Math.max(start, anchor) : start;
}

/** Picks the subscription that currently grants the paid plan. */
export function currentCycleSubscription(
  rows: CycleSubscription[],
  plan: string,
  legacy: boolean,
  now: number,
): CycleSubscription | null {
  const matching = rows.filter((row) => legacy || row.plan === plan || row.plan === null);
  const rank = (row: CycleSubscription): number => {
    if (row.provider === "stripe" && ["active", "trialing"].includes(row.status)) return 3;
    if (row.provider === "mercadopago" && row.status === "authorized") return 3;
    const end = timeOf(row.paid_through) ?? timeOf(row.current_period_end);
    if (end !== null && end > now && ["canceled", "cancelled", "past_due"].includes(row.status)) return 2;
    // Mercado Pago can keep access briefly after the stored renewal date.
    if (row.status === "canceled" || row.status === "cancelled") {
      return timeOf(row.paid_through) !== null ? 1 : 0;
    }
    return 0;
  };
  const eligible = matching.filter((row) => rank(row) > 0);
  eligible.sort((a, b) =>
    rank(b) - rank(a) ||
    (timeOf(b.updated_at) ?? 0) - (timeOf(a.updated_at) ?? 0) ||
    (timeOf(b.current_period_end) ?? 0) - (timeOf(a.current_period_end) ?? 0),
  );
  return eligible[0] ?? null;
}

export type CycleAnchor = { time: number; actualStart: boolean };
const startCache = new Map<string, { value: CycleAnchor | null; expires: number }>();

/** Reads the original subscription start from the payment provider's read-only API. */
export async function providerSubscriptionStart(row: CycleSubscription): Promise<CycleAnchor | null> {
  const cacheKey = row.provider + ":" + row.id;
  const cached = startCache.get(cacheKey);
  if (cached && cached.expires > Date.now()) return cached.value;

  let value: CycleAnchor | null = null;
  try {
    if (row.provider === "stripe") {
      const key = process.env.STRIPE_SECRET_KEY?.trim();
      if (key) {
        const res = await fetch("https://api.stripe.com/v1/subscriptions/" + encodeURIComponent(row.id), {
          headers: { Authorization: "Bearer " + key },
          signal: AbortSignal.timeout(2500),
          cache: "no-store",
        });
        if (res.ok) {
          const data = (await res.json()) as { billing_cycle_anchor?: number; start_date?: number };
          const unix = typeof data.start_date === "number" ? data.start_date : data.billing_cycle_anchor;
          if (typeof unix === "number" && Number.isFinite(unix)) value = { time: unix * 1000, actualStart: true };
        }
      }
    } else if (row.provider === "mercadopago") {
      const token = process.env.MERCADOPAGO_ACCESS_TOKEN?.trim();
      if (token) {
        const res = await fetch("https://api.mercadopago.com/preapproval/" + encodeURIComponent(row.id), {
          headers: { Authorization: "Bearer " + token },
          signal: AbortSignal.timeout(2500),
          cache: "no-store",
        });
        if (res.ok) {
          const data = (await res.json()) as {
            date_created?: string;
            next_payment_date?: string;
            auto_recurring?: { start_date?: string | null };
          };
          const start = timeOf(data.auto_recurring?.start_date) ?? timeOf(data.date_created);
          const next = timeOf(row.current_period_end) ?? timeOf(data.next_payment_date);
          if (start !== null) value = { time: start, actualStart: true };
          // A pending preapproval can be authorized on a later day. Follow the provider's billing date then.
          if (start !== null && next !== null && next > start) {
            const b = new Date(next);
            if (subscriptionCycleStart(start, next, true) !== next &&
                new Date(start).getUTCDate() !== b.getUTCDate()) {
              const last = new Date(Date.UTC(b.getUTCFullYear(), b.getUTCMonth() + 1, 0)).getUTCDate();
              if (b.getUTCDate() !== Math.min(new Date(start).getUTCDate(), last)) {
                value = { time: next, actualStart: false };
              }
            }
          }
        }
      }
    }
  } catch {
    value = null;
  }

  if (startCache.size >= 500) startCache.clear();
  startCache.set(cacheKey, { value, expires: Date.now() + (value === null ? 60_000 : 60 * 60_000) });
  return value;
}

export function resolveCycle(input: {
  providerStart: CycleAnchor | null;
  subscription: CycleSubscription | null;
  trialStartedAt: unknown;
  createdAt: unknown;
  now: number;
}): number {
  const { providerStart, subscription, now } = input;
  if (providerStart?.actualStart) return subscriptionCycleStart(providerStart.time, now, true);
  const renewal = providerStart?.time ?? timeOf(subscription?.current_period_end) ?? timeOf(subscription?.paid_through);
  if (renewal !== null) {
    const start = subscriptionCycleStart(renewal, now, false);
    const account = timeOf(input.trialStartedAt) ?? timeOf(input.createdAt);
    return account !== null && start < account && account <= now ? account : start;
  }
  const fallback = timeOf(input.trialStartedAt) ?? timeOf(input.createdAt);
  return subscriptionCycleStart(fallback ?? now, now, true);
}
