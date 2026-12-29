import {
  mercadoPagoEndsPlan,
  mercadoPagoGrantsPremium,
  parseExternalReference,
  premiumUntilFromUnix,
  verifyMercadoPagoSignature,
} from "@/lib/billing-rules";
import { extendPremium } from "@/lib/plan";
import { isPaidPlan, type PaidPlanId } from "@/lib/plans";
import { currentPlanOf, saveSubscription, setPlan } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function nextCharge(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const time = Date.parse(value);
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
}

export async function POST(req: Request) {
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN?.trim() || "";
  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET?.trim() || "";
  if (!token || !secret) return Response.json({ error: "unavailable" }, { status: 503 });
  const url = new URL(req.url);
  const body = (await req.json().catch(() => null)) as
    | { type?: unknown; topic?: unknown; data?: { id?: unknown }; id?: unknown }
    | null;
  const queryId = url.searchParams.get("data.id") || url.searchParams.get("id") || "";
  const rawId = queryId || body?.data?.id || body?.id || "";
  const id = String(rawId).replace(/[^\w-]/g, "").slice(0, 80);

  // Mercado Pago signs the data.id query parameter.
  const valid = await verifyMercadoPagoSignature({
    secret,
    signature: req.headers.get("x-signature"),
    requestId: req.headers.get("x-request-id"),
    dataId: queryId || id,
  });
  if (!valid) return Response.json({ error: "invalid" }, { status: 401 });
  if (!id) return Response.json({ ok: true });

  const topic = String(body?.type || body?.topic || url.searchParams.get("type") || url.searchParams.get("topic") || "");
  if (topic && !/preapproval|subscription/i.test(topic)) return Response.json({ ok: true });

  let upstream: Response;
  try {
    upstream = await fetch(`https://api.mercadopago.com/preapproval/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(12_000),
    });
  } catch {
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
  if (upstream.status >= 500) return Response.json({ error: "unavailable" }, { status: 503 });
  if (!upstream.ok) return Response.json({ ok: true });
  const preapproval = (await upstream.json().catch(() => null)) as {
    id?: unknown;
    status?: unknown;
    external_reference?: unknown;
    next_payment_date?: unknown;
  } | null;
  const ref = parseExternalReference(preapproval?.external_reference);
  if (!UUID.test(ref.companionId)) return Response.json({ ok: true });
  const companionId = ref.companionId;
  const plan: PaidPlanId | null = isPaidPlan(ref.plan) ? ref.plan : await currentPlanOf(companionId);
  const status = String(preapproval?.status || "");
  const periodEnd = nextCharge(preapproval?.next_payment_date) || premiumUntilFromUnix(null);

  await saveSubscription({
    id: typeof preapproval?.id === "string" ? preapproval.id : id,
    companionId,
    provider: "mercadopago",
    status: status || "unknown",
    plan,
    currentPeriodEnd: periodEnd,
    cancelAtPeriodEnd: false,
  });

  if (mercadoPagoGrantsPremium(status) && plan) {
    await setPlan(companionId, plan, extendPremium());
  } else if (mercadoPagoEndsPlan(status)) {
    // A user cancellation keeps the plan until the end of the paid month (cancel_at in subscriptions).
    const keepUntil = await paidThroughAfterCancel(companionId, id);
    const current = await currentPlanOf(companionId);
    if (keepUntil) {
      if (plan) await setPlan(companionId, plan, keepUntil);
    } else if (!plan || !current || current === plan) {
      await setPlan(companionId, null, null);
    }
  }
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}

async function paidThroughAfterCancel(companionId: string, subscriptionId: string): Promise<string | null> {
  const { cancelledPaidThrough } = await import("@/lib/store");
  return cancelledPaidThrough(companionId, subscriptionId);
}
