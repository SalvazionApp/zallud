import { actor } from "@/lib/companion-id";
import { checkoutUrl, publicOrigin } from "@/lib/billing-rules";
import { isPaidPlan, mercadoPagoClpFor, PAID_PLANS, paymentAvailability } from "@/lib/plans";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function readPlan(req: Request): Promise<unknown> {
  const body = (await req.json().catch(() => null)) as { plan?: unknown } | null;
  if (body && typeof body === "object" && "plan" in body) return body.plan;
  return new URL(req.url).searchParams.get("plan");
}

export async function POST(req: Request) {
  const limited = rateLimit(`billing-mp:${clientIp(req)}`, 8, 10 * 60 * 1000);
  if (!limited.ok) {
    return Response.json(
      { error: "rate" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }
  const access = await actor();
  if (!access.signedIn || !access.email) return Response.json({ error: "auth" }, { status: 401 });
  const plan = await readPlan(req);
  if (!isPaidPlan(plan)) return Response.json({ error: "plan" }, { status: 400 });
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN?.trim() || "";
  if (!token || !paymentAvailability().mercadopago) return Response.json({ error: "unavailable" }, { status: 503 });

  const origin = publicOrigin(req.headers.get("x-forwarded-host") || req.headers.get("host"));
  // Chilean Mercado Pago accounts charge subscriptions in CLP.
  const amount = mercadoPagoClpFor(plan);
  if (amount === null) return Response.json({ error: "unavailable" }, { status: 503 });

  let upstream: Response;
  try {
    upstream = await fetch("https://api.mercadopago.com/preapproval", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        reason: `Zallud ${PAID_PLANS[plan].names.es} / ${PAID_PLANS[plan].names.en}`,
        external_reference: `${access.id}:${plan}`,
        payer_email: access.email,
        back_url: `${origin}/app?plan=listo`,
        notification_url: "https://www.zallud.com/api/billing/mercadopago/webhook",
        status: "pending",
        auto_recurring: {
          frequency: 1,
          frequency_type: "months",
          transaction_amount: amount,
          currency_id: "CLP",
        },
      }),
      signal: AbortSignal.timeout(12_000),
    });
  } catch {
    console.error(JSON.stringify({ service: "zallud", route: "mercadopago", code: "timeout" }));
    return Response.json({ error: "unavailable" }, { status: 503 });
  }

  const url = checkoutUrl(await upstream.json().catch(() => null));
  if (!upstream.ok || !url) {
    console.error(JSON.stringify({ service: "zallud", route: "mercadopago", code: "upstream", status: upstream.status }));
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
  return Response.json({ url, plan }, { headers: { "Cache-Control": "no-store" } });
}
