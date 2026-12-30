import Stripe from "stripe";
import { premiumUntilFromUnix, stripeGrantsPremium } from "@/lib/billing-rules";
import { extendPremium } from "@/lib/plan";
import { isPaidPlan, planForStripePrice, type PaidPlanId } from "@/lib/plans";
import { currentPlanOf, saveSubscription, setPlan } from "@/lib/store";
import { notifyCancellation } from "@/lib/cancellation-mail";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function companionIdFrom(value: unknown): string {
  if (!value || typeof value !== "object") return "";
  const record = value as { client_reference_id?: unknown; metadata?: { companion_id?: unknown } };
  const id = record.metadata?.companion_id || record.client_reference_id;
  return typeof id === "string" && UUID.test(id) ? id : "";
}

function idOf(value: unknown): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && typeof (value as { id?: unknown }).id === "string") {
    return (value as { id: string }).id;
  }
  return "";
}

async function planOfSubscription(stripe: Stripe, subscription: Stripe.Subscription): Promise<PaidPlanId | null> {
  const priceId = subscription.items?.data?.[0]?.price?.id;
  const byPrice = planForStripePrice(priceId);
  if (byPrice) return byPrice;
  const meta = subscription.metadata?.plan;
  return isPaidPlan(meta) ? meta : null;
}

async function applySubscription(stripe: Stripe, subscription: Stripe.Subscription, companionHint = "") {
  const companionId = companionIdFrom(subscription) || companionHint;
  if (!companionId) return;
  const plan = await planOfSubscription(stripe, subscription);
  const item = subscription.items?.data?.[0] as { current_period_end?: unknown } | undefined;
  const periodEnd =
    premiumUntilFromUnix(item?.current_period_end) ||
    premiumUntilFromUnix((subscription as unknown as { current_period_end?: unknown }).current_period_end);
  const grants = stripeGrantsPremium(subscription.status);
  await saveSubscription({
    id: subscription.id,
    companionId,
    provider: "stripe",
    status: String(subscription.status),
    plan,
    currentPeriodEnd: periodEnd,
    cancelAtPeriodEnd: Boolean(subscription.cancel_at_period_end),
  });
  if (grants && plan) {
    await setPlan(companionId, plan, periodEnd || extendPremium());
  } else if (!grants && ["canceled", "unpaid", "incomplete_expired", "paused"].includes(String(subscription.status))) {
    // Only downgrade if this subscription is the plan the companion currently has.
    const current = await currentPlanOf(companionId);
    if (!plan || !current || current === plan) await setPlan(companionId, null, null);
  }
}

export async function POST(req: Request) {
  const key = process.env.STRIPE_SECRET_KEY?.trim() || "";
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim() || "";
  if (!key || !secret) return Response.json({ error: "unavailable" }, { status: 503 });
  const signature = req.headers.get("stripe-signature") || "";
  const payload = await req.text();
  const stripe = new Stripe(key);
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, secret);
  } catch {
    return Response.json({ error: "invalid" }, { status: 400 });
  }

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      const companionId = companionIdFrom(session);
      const subscriptionId = idOf(session.subscription);
      if (companionId && subscriptionId && session.mode === "subscription") {
        const subscription = await stripe.subscriptions.retrieve(subscriptionId);
        if (!subscription.metadata?.companion_id) {
          subscription.metadata = { ...(subscription.metadata || {}), companion_id: companionId };
        }
        await applySubscription(stripe, subscription, companionId);
      }
    } else if (
      event.type === "customer.subscription.created" ||
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted"
    ) {
      const subscription = event.data.object;
      await applySubscription(stripe, subscription);
      const companionId = companionIdFrom(subscription);
      const deleted = event.type === "customer.subscription.deleted";
      const scheduled = Boolean(subscription.cancel_at_period_end || subscription.cancel_at);
      if (
        companionId &&
        event.type !== "customer.subscription.created" &&
        (deleted || (scheduled && subscription.status !== "canceled" && subscription.status !== "incomplete_expired"))
      ) {
        try {
          const item = subscription.items?.data?.[0] as { current_period_end?: unknown } | undefined;
          const periodEnd =
            premiumUntilFromUnix(subscription.cancel_at) ||
            premiumUntilFromUnix(item?.current_period_end) ||
            premiumUntilFromUnix((subscription as unknown as { current_period_end?: unknown }).current_period_end);
          const plan = await planOfSubscription(stripe, subscription);
          await notifyCancellation({
            provider: "stripe",
            subscriptionId: subscription.id,
            companionId,
            plan,
            until: deleted
              ? premiumUntilFromUnix(subscription.ended_at) || new Date().toISOString()
              : periodEnd,
            ended: deleted,
          });
        } catch {
          console.error(JSON.stringify({ service: "zallud", route: "stripe-webhook", code: "cancellation-mail" }));
        }
      }
    }
  } catch {
    console.error(JSON.stringify({ service: "zallud", route: "stripe-webhook", code: "apply" }));
    return Response.json({ error: "unavailable" }, { status: 503 });
  }

  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
