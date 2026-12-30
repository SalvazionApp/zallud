import Stripe from "stripe";
import { actor } from "@/lib/companion-id";
import { publicOrigin } from "@/lib/billing-rules";
import { isPaidPlan, PAID_PLANS, paymentAvailability, stripePriceFor } from "@/lib/plans";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function readPlan(req: Request): Promise<unknown> {
  const body = (await req.json().catch(() => null)) as { plan?: unknown } | null;
  if (body && typeof body === "object" && "plan" in body) return body.plan;
  return new URL(req.url).searchParams.get("plan");
}

export async function POST(req: Request) {
  const limited = rateLimit(`billing:${clientIp(req)}`, 8, 10 * 60 * 1000);
  if (!limited.ok) {
    return Response.json(
      { error: "rate" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }
  const access = await actor();
  if (!access.signedIn) return Response.json({ error: "auth" }, { status: 401 });
  const plan = await readPlan(req);
  if (!isPaidPlan(plan)) return Response.json({ error: "plan" }, { status: 400 });
  const key = process.env.STRIPE_SECRET_KEY?.trim() || "";
  const price = stripePriceFor(plan);
  if (!key || !price || !paymentAvailability().stripe) return Response.json({ error: "unavailable" }, { status: 503 });

  const origin = publicOrigin(req.headers.get("x-forwarded-host") || req.headers.get("host"));
  try {
    const stripe = new Stripe(key);
    // The 3-day free trial is handled by Zallud, so Checkout gets no trial_period_days.
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price, quantity: 1 }],
      client_reference_id: access.id,
      customer_email: access.email || undefined,
      metadata: { companion_id: access.id, product: "zallud", plan },
      subscription_data: { metadata: { companion_id: access.id, product: "zallud", plan } },
      success_url: `${origin}/app?plan=listo`,
      cancel_url: `${origin}/plans?plan=volver`,
    });
    if (!session.url?.startsWith("https://")) {
      return Response.json({ error: "unavailable" }, { status: 503 });
    }
    return Response.json(
      { url: session.url, plan, amount: PAID_PLANS[plan].usd },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    console.error(JSON.stringify({ service: "zallud", route: "stripe", code: "checkout" }));
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}
