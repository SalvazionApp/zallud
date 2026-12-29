import { actor } from "@/lib/companion-id";
import { mercadoPagoClpFor, PAID_PLAN_IDS, paymentAvailability } from "@/lib/plans";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { liveSubscriptions, loadAccess } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Plan state for the pricing page, plus the CLP amounts shown for Mercado Pago. */
export async function GET(req: Request) {
  const limited = rateLimit(`billing-status:${clientIp(req)}`, 60, 10 * 60 * 1000);
  if (!limited.ok) return Response.json({ error: "rate" }, { status: 429 });
  const access = await actor();
  const prices = Object.fromEntries(PAID_PLAN_IDS.map((id) => [id, mercadoPagoClpFor(id)]));
  const payments = paymentAvailability();
  if (!access.signedIn) {
    return Response.json(
      { signedIn: false, access: "anonymous", plan: null, clp: prices, payments },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
  const loaded = await loadAccess(access);
  const state = loaded.state;
  const subs = state.kind === "paid" ? await liveSubscriptions(access.id) : [];
  return Response.json(
    {
      signedIn: true,
      access: state.kind,
      plan: state.kind === "paid" ? state.plan : null,
      trialDaysLeft: state.kind === "trial" ? state.daysLeft : null,
      paidUntil: state.kind === "paid" && state.until ? new Date(state.until).toISOString() : null,
      minutesLeft: state.kind === "paid" ? loaded.minutesLeft : null,
      cancelScheduled: subs.some((sub) => sub.cancelAtPeriodEnd || Boolean(sub.paidThrough)),
      canCancel: subs.some((sub) => !(sub.cancelAtPeriodEnd || sub.paidThrough)),
      clp: prices,
      payments,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
