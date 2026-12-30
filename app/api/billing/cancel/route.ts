import Stripe from "stripe";
import { actor } from "@/lib/companion-id";
import { notifyCancellation, type CancellationNotice } from "@/lib/cancellation-mail";
import { extendPremium } from "@/lib/plan";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { liveSubscriptions, markCancelAtPeriodEnd, premiumUntilOf, saveSubscription } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Cancel path. The subscription stops renewing and the plan stays active until the end of the paid month.
 * - Stripe: cancel_at_period_end = true.
 * - Mercado Pago: the preapproval is cancelled (it has no cancel-at-period-end), and Zallud keeps the plan
 *   until premium_until. The webhook honours subscriptions.paid_through.
 */
export async function POST(req: Request) {
  const limited = rateLimit(`billing-cancel:${clientIp(req)}`, 6, 10 * 60 * 1000);
  if (!limited.ok) return Response.json({ error: "rate" }, { status: 429 });
  const access = await actor();
  if (!access.signedIn) return Response.json({ error: "auth" }, { status: 401 });

  const subs = (await liveSubscriptions(access.id)).filter((sub) => !(sub.cancelAtPeriodEnd || sub.paidThrough));
  if (!subs.length) return Response.json({ error: "none" }, { status: 404 });
  const until = (await premiumUntilOf(access.id)) || extendPremium();

  let cancelled = 0;
  let keepsUntil: string | null = null;
  const notices: CancellationNotice[] = [];
  for (const sub of subs) {
    try {
      if (sub.provider === "stripe") {
        const key = process.env.STRIPE_SECRET_KEY?.trim() || "";
        if (!key) continue;
        const updated = await new Stripe(key).subscriptions.update(sub.id, { cancel_at_period_end: true });
        const item = updated.items?.data?.[0] as { current_period_end?: unknown } | undefined;
        const end =
          typeof item?.current_period_end === "number"
            ? new Date(item.current_period_end * 1000).toISOString()
            : sub.currentPeriodEnd || until;
        await saveSubscription({
          id: sub.id,
          companionId: access.id,
          provider: "stripe",
          status: String(updated.status),
          plan: sub.plan,
          currentPeriodEnd: end,
          cancelAtPeriodEnd: true,
        });
        keepsUntil = end;
        cancelled += 1;
        notices.push({
          provider: "stripe", subscriptionId: sub.id, companionId: access.id,
          plan: sub.plan, until: end, email: access.email,
        });
      } else {
        const token = process.env.MERCADOPAGO_ACCESS_TOKEN?.trim() || "";
        if (!token) continue;
        const res = await fetch(`https://api.mercadopago.com/preapproval/${encodeURIComponent(sub.id)}`, {
          method: "PUT",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify({ status: "cancelled" }),
          signal: AbortSignal.timeout(12_000),
        });
        if (!res.ok) continue;
        const keep = sub.currentPeriodEnd && Date.parse(sub.currentPeriodEnd) > Date.now() ? sub.currentPeriodEnd : until;
        await markCancelAtPeriodEnd(sub.id, keep);
        keepsUntil = keep;
        cancelled += 1;
        notices.push({
          provider: "mercadopago", subscriptionId: sub.id, companionId: access.id,
          plan: sub.plan, until: keep, email: access.email,
        });
      }
    } catch {
      console.error(JSON.stringify({ service: "zallud", route: "billing-cancel", code: "provider" }));
    }
  }
  if (!cancelled) return Response.json({ error: "unavailable" }, { status: 503 });
  await Promise.allSettled(notices.map((notice) => notifyCancellation(notice)));
  return Response.json({ ok: true, until: keepsUntil }, { headers: { "Cache-Control": "no-store" } });
}
