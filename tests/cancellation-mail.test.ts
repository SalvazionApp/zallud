import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import Module from "node:module";
import test from "node:test";
import Stripe from "stripe";

type Row = Record<string, any>;
const userId = "11111111-1111-4111-8111-111111111111";
const endSeconds = Math.floor(Date.now() / 1000) + 20 * 24 * 60 * 60;
const end = new Date(endSeconds * 1000).toISOString();

process.env.NEXT_PUBLIC_SUPABASE_URL = "http://supabase.test";
process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-key";
process.env.RESEND_API_KEY = "test-resend-key";
process.env.STRIPE_SECRET_KEY = "sk_test_fake";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
process.env.MERCADOPAGO_ACCESS_TOKEN = "test-mp";
process.env.MERCADOPAGO_WEBHOOK_SECRET = "test-mp-secret";

let db: Record<string, Row[]> = {};
let sent: Array<{ body: Row; key: string | null }> = [];
let mailMode: "ok" | "fail" | "throw" = "ok";
let providerFails = false;
let requestNo = 0;

function reset(provider: "stripe" | "mercadopago" = "stripe") {
  db = {
    companions: [{ id: userId, user_id: null, email: "person@example.com", plan: "amigo", premium_until: end }],
    subscriptions: [{
      id: provider === "stripe" ? "sub_test" : "mp_test",
      companion_id: userId,
      provider,
      status: provider === "stripe" ? "active" : "authorized",
      plan: "amigo",
      current_period_end: end,
      cancel_at_period_end: false,
      paid_through: null,
    }],
    cancellation_emails: [],
  };
  sent = [];
  mailMode = "ok";
  providerFails = false;
}

function json(data: unknown, status = 200) {
  return new Response(status === 204 ? null : JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}

globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const request = new Request(input, init);
  const url = new URL(request.url);
  const method = request.method;
  const raw = method === "GET" || method === "HEAD" ? "" : await request.text();

  if (url.hostname === "api.resend.com") {
    if (mailMode === "throw") throw new Error("network");
    if (mailMode === "fail") return json({ message: "failed" }, 500);
    sent.push({ body: JSON.parse(raw), key: request.headers.get("idempotency-key") });
    return json({ id: "mail_" + sent.length });
  }
  if (url.hostname === "api.stripe.com") {
    if (providerFails) return json({ error: { message: "failed", type: "invalid_request_error" } }, 400);
    return json({
      id: "sub_test", object: "subscription", status: "active", cancel_at_period_end: true,
      items: { data: [{ current_period_end: endSeconds }] },
    });
  }
  if (url.hostname === "api.mercadopago.com") {
    if (providerFails && method === "PUT") return json({ message: "failed" }, 400);
    return json({ id: "mp_test", status: "cancelled", external_reference: userId + ":amigo", next_payment_date: null });
  }
  if (url.hostname === "supabase.test") {
    const table = url.pathname.replace("/rest/v1/", "");
    const rows = db[table];
    if (!rows) throw new Error("Unexpected table " + table);
    const matches = (row: Row) => {
      for (const [key, value] of url.searchParams) {
        if (value.startsWith("eq.") && String(row[key]) !== value.slice(3)) return false;
      }
      return true;
    };
    const body = raw ? JSON.parse(raw) : null;
    let result: Row[];
    if (method === "GET") result = rows.filter(matches);
    else if (method === "PATCH") {
      result = rows.filter(matches);
      for (const row of result) Object.assign(row, body);
    } else if (method === "POST") {
      result = [];
      for (const item of Array.isArray(body) ? body : [body]) {
        const pk = table === "cancellation_emails" ? "event_key" : "id";
        const existing = rows.find((row) => row[pk] === item[pk]);
        if (existing) {
          if ((request.headers.get("prefer") || "").includes("merge-duplicates")) {
            Object.assign(existing, item);
            result.push(existing);
          } else {
            return json({ code: "23505", message: "duplicate key" }, 409);
          }
        } else {
          rows.push({ ...item });
          result.push(rows[rows.length - 1]);
        }
      }
    } else throw new Error("Unexpected method " + method);

    if ((request.headers.get("accept") || "").includes("vnd.pgrst.object")) {
      return result.length ? json(result[0]) : json({ code: "PGRST116", message: "no rows" }, 406);
    }
    const prefer = request.headers.get("prefer") || "";
    if (method !== "GET" && !prefer.includes("return=representation")) return json(null, 204);
    return json(result);
  }
  throw new Error("Unexpected request " + url.hostname);
}) as typeof fetch;

// The cancel route requires a signed-in user; replace only that session lookup.
const loader = Module as unknown as { _load: (request: string, parent: unknown, ...rest: unknown[]) => unknown };
const originalLoad = loader._load;
loader._load = function (request: string, parent: unknown, ...rest: unknown[]) {
  if (request === "@/lib/companion-id") {
    return { actor: async () => ({ id: userId, signedIn: true, email: "person@example.com" }) };
  }
  return originalLoad.call(this, request, parent, ...rest);
};

const load = Module.createRequire(__filename);
const mail = load("../lib/cancellation-mail") as typeof import("../lib/cancellation-mail");
const cancel = load("../app/api/billing/cancel/route") as typeof import("../app/api/billing/cancel/route");
const stripeHook = load("../app/api/billing/stripe/webhook/route") as typeof import("../app/api/billing/stripe/webhook/route");
const mpHook = load("../app/api/billing/mercadopago/webhook/route") as typeof import("../app/api/billing/mercadopago/webhook/route");

// Keep Stripe SDK calls local as well; the SDK does not necessarily use global fetch.
const stripeProbe = new Stripe("sk_test_fake");
const subscriptionProto = Object.getPrototypeOf(stripeProbe.subscriptions) as {
  update: (...args: unknown[]) => Promise<unknown>;
};
subscriptionProto.update = async () => {
  if (providerFails) throw new Error("provider failed");
  return {
    id: "sub_test",
    object: "subscription",
    status: "active",
    cancel_at_period_end: true,
    items: { data: [{ current_period_end: endSeconds }] },
  };
};

function userCancel() {
  requestNo += 1;
  return cancel.POST(new Request("https://www.zallud.com/api/billing/cancel", {
    method: "POST",
    headers: { "x-forwarded-for": "192.0.2." + requestNo },
  }));
}

async function stripeEvent(type: string, cancelled: boolean, valid = true) {
  const payload = JSON.stringify({
    id: "evt_test",
    type,
    data: {
      object: {
        id: "sub_test",
        object: "subscription",
        status: type === "customer.subscription.deleted" ? "canceled" : "active",
        cancel_at_period_end: cancelled,
        cancel_at: null,
        ended_at: type === "customer.subscription.deleted" ? Math.floor(Date.now() / 1000) : null,
        metadata: { companion_id: userId, plan: "amigo" },
        items: { data: [{ current_period_end: endSeconds, price: { id: "price_test" } }] },
      },
    },
  });
  const stripe = new Stripe("sk_test_fake");
  const signature = stripe.webhooks.generateTestHeaderString({ payload, secret: valid ? "whsec_test" : "wrong" });
  return stripeHook.POST(new Request("https://www.zallud.com/api/billing/stripe/webhook", {
    method: "POST", headers: { "stripe-signature": signature }, body: payload,
  }));
}

async function mercadoEvent(valid = true) {
  const ts = String(Math.floor(Date.now() / 1000));
  const v1 = createHmac("sha256", valid ? "test-mp-secret" : "wrong")
    .update("id:mp_test;request-id:req1;ts:" + ts + ";")
    .digest("hex");
  return mpHook.POST(new Request("https://www.zallud.com/api/billing/mercadopago/webhook?data.id=mp_test", {
    method: "POST",
    headers: { "x-signature": "ts=" + ts + ",v1=" + v1, "x-request-id": "req1" },
    body: JSON.stringify({ type: "subscription_preapproval", data: { id: "mp_test" } }),
  }));
}

test("cancellation email is branded and includes all five languages, Spanish first", () => {
  const result = mail.cancellationMail({ plan: "amigo", until: end });
  const titles = [
    "Tu cancelación está confirmada",
    "Your cancellation is confirmed",
    "Votre résiliation est confirmée",
    "La tua disdetta è confermata",
    "Seu cancelamento está confirmado",
  ];
  let previous = -1;
  for (const title of titles) {
    const index = result.text.indexOf(title);
    assert.ok(index > previous, title);
    previous = index;
  }
  for (const word of ["Amigo", "Friend", "Ami", "Amico", "(UTC)", "info@salvazion.org", "https://www.zallud.com/plans"]) {
    assert.ok(result.text.includes(word), word);
    assert.ok(result.html.includes(word), word);
  }
  assert.match(result.text, /No haremos más cobros/);
  assert.match(result.text, /minutos que te queden/);
  assert.match(result.html, /https:\/\/www\.zallud\.com\/logo\.png/);
  assert.doesNotMatch(result.text + result.html, /\\u00a0|\\n/);
  const ended = mail.cancellationMail({ plan: "amigo", until: end, ended: true });
  assert.match(ended.text, /ha finalizado/);
  assert.doesNotMatch(ended.text, /seguirá activo/);
});

test("Stripe: Plans cancellation sends once and later webhooks do not repeat it", async () => {
  reset("stripe");
  assert.equal((await stripeEvent("customer.subscription.updated", false)).status, 200);
  assert.equal(sent.length, 0);
  const response = await userCancel();
  assert.equal(response.status, 200);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].body.from, "Zallud <info@salvazion.org>");
  assert.deepEqual(sent[0].body.to, ["person@example.com"]);
  assert.equal((await stripeEvent("customer.subscription.updated", true)).status, 200);
  assert.equal((await stripeEvent("customer.subscription.deleted", true)).status, 200);
  assert.equal(sent.length, 1);
  assert.equal(db.cancellation_emails[0].status, "sent");
});

test("Stripe webhook cancellation sends without a request from Plans", async () => {
  reset("stripe");
  assert.equal((await stripeEvent("customer.subscription.updated", true, false)).status, 400);
  assert.equal(sent.length, 0);
  assert.equal((await stripeEvent("customer.subscription.updated", true)).status, 200);
  assert.equal((await stripeEvent("customer.subscription.updated", true)).status, 200);
  assert.equal(sent.length, 1);
  assert.match(sent[0].body.text, /seguirá activo/);
});

test("Mercado Pago: Plans and webhook share one email", async () => {
  reset("mercadopago");
  assert.equal((await userCancel()).status, 200);
  assert.equal((await mercadoEvent()).status, 200);
  assert.equal((await mercadoEvent()).status, 200);
  assert.equal(sent.length, 1);
  assert.equal(db.companions[0].plan, "amigo");
});

test("Mercado Pago external cancellation preserves the paid cycle and sends one email", async () => {
  reset("mercadopago");
  assert.equal((await mercadoEvent(false)).status, 401);
  assert.equal(sent.length, 0);
  assert.equal((await mercadoEvent()).status, 200);
  assert.equal((await mercadoEvent()).status, 200);
  assert.equal(sent.length, 1);
  assert.match(sent[0].body.text, /seguirá activo/);
  assert.equal(db.companions[0].premium_until, end);
});

test("concurrent notifications send only one email", async () => {
  reset();
  const notice = { provider: "stripe" as const, subscriptionId: "sub_test", companionId: userId, plan: "amigo" as const, until: end };
  const results = await Promise.all([mail.notifyCancellation(notice), mail.notifyCancellation(notice), mail.notifyCancellation(notice)]);
  assert.equal(results.filter((r) => r === "sent").length, 1);
  assert.equal(sent.length, 1);
});

test("email failure does not fail cancellation and a later webhook retries", async () => {
  for (const mode of ["fail", "throw"] as const) {
    reset("stripe");
    mailMode = mode;
    const response = await userCancel();
    assert.equal(response.status, 200);
    assert.equal(db.subscriptions[0].cancel_at_period_end, true);
    assert.equal(db.cancellation_emails[0].status, "failed");
    mailMode = "ok";
    assert.equal((await stripeEvent("customer.subscription.updated", true)).status, 200);
    assert.equal(sent.length, 1);
  }
  reset("mercadopago");
  mailMode = "throw";
  assert.equal((await mercadoEvent()).status, 200);
});

test("provider failure sends no cancellation email", async () => {
  for (const provider of ["stripe", "mercadopago"] as const) {
    reset(provider);
    providerFails = true;
    assert.equal((await userCancel()).status, 503);
    assert.equal(sent.length, 0);
  }
});

test.after(() => {
  loader._load = originalLoad;
});
