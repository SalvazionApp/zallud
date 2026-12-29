import assert from "node:assert/strict";
import test from "node:test";
import { createHmac } from "node:crypto";
import {
  mercadoPagoManifest,
  parseExternalReference,
  parseMercadoPagoSignature,
  verifyMercadoPagoSignature,
} from "../lib/billing-rules";
import { firstConversationPrompt, BILLING_COPY } from "../lib/billing-copy";
import {
  accessState,
  mercadoPagoClpFor,
  PAID_PLANS,
  planForStripePrice,
  paymentAvailability,
  planName,
  TRIAL_MS,
} from "../lib/plans";

test("there are three monthly plans with the minutes Cristian defined, and no free plan", () => {
  assert.equal(PAID_PLANS.companero.usd, 39);
  assert.equal(PAID_PLANS.companero.monthlyMinutes, 240);
  assert.equal(PAID_PLANS.amigo.usd, 79);
  assert.equal(PAID_PLANS.amigo.monthlyMinutes, 480);
  assert.equal(PAID_PLANS.hermano.usd, 119);
  assert.equal(PAID_PLANS.hermano.monthlyMinutes, 720);
  assert.equal(planName("companero", "es"), "Compañero");
  assert.equal(planName("companero", "en"), "Partner");
  assert.equal(planName("amigo", "fr"), "Friend");
  assert.equal(planName("hermano", "pt"), "Brother");
});

test("Mercado Pago amounts are CLP and can be overridden by env", () => {
  assert.equal(mercadoPagoClpFor("companero", {}), 39990);
  assert.equal(mercadoPagoClpFor("amigo", {}), 80990);
  assert.equal(mercadoPagoClpFor("hermano", {}), 120990);
  assert.equal(mercadoPagoClpFor("amigo", { MERCADOPAGO_CLP_AMIGO: "79990" }), 79990);
  assert.equal(mercadoPagoClpFor("amigo", { MERCADOPAGO_CLP_AMIGO: "abc" }), null);
});

test("a Stripe price maps back to its plan", () => {
  const env = { STRIPE_PRICE_COMPANERO: "price_c", STRIPE_PRICE_AMIGO: "price_a", STRIPE_PRICE_HERMANO: "price_h" };
  assert.equal(planForStripePrice("price_a", env), "amigo");
  assert.equal(planForStripePrice("price_x", env), null);
});

test("the 3-day trial starts at account creation and ends after three days", () => {
  const now = Date.parse("2026-12-29T15:00:00.000Z");
  const fresh = accessState({ plan: "trial", trial_started_at: new Date(now - 60_000).toISOString() }, true, now);
  assert.equal(fresh.kind, "trial");
  const old = accessState({ plan: "trial", trial_started_at: new Date(now - TRIAL_MS - 1).toISOString() }, true, now);
  assert.equal(old.kind, "trial_ended");
  const legacyFree = accessState({ plan: "free", created_at: new Date(now - 60_000).toISOString() }, true, now);
  assert.equal(legacyFree.kind, "trial");
  assert.equal(accessState(null, false, now).kind, "anonymous");
});

test("a paid plan counts only while premium_until is ahead", () => {
  const now = Date.parse("2026-12-29T15:00:00.000Z");
  const paid = accessState(
    { plan: "hermano", premium_until: "2027-01-20T00:00:00.000Z", trial_started_at: "2026-12-01T00:00:00.000Z" },
    true,
    now,
  );
  assert.equal(paid.kind, "paid");
  if (paid.kind === "paid") assert.equal(paid.monthlyMinutes, 720);
  const expired = accessState(
    { plan: "amigo", premium_until: "2026-12-20T00:00:00.000Z", trial_started_at: "2026-12-01T00:00:00.000Z" },
    true,
    now,
  );
  assert.equal(expired.kind, "trial_ended");
});

test("Mercado Pago webhook signatures are verified", async () => {
  const secret = "test-secret";
  const dataId = "2c938084726fca480172750000000000";
  const requestId = "req-1";
  const ts = "1704908010";
  const v1 = createHmac("sha256", secret).update(mercadoPagoManifest(dataId, requestId, ts)).digest("hex");
  assert.deepEqual(parseMercadoPagoSignature(`ts=${ts},v1=${v1}`), { ts, v1 });
  assert.equal(
    await verifyMercadoPagoSignature({ secret, signature: `ts=${ts},v1=${v1}`, requestId, dataId }),
    true,
  );
  assert.equal(
    await verifyMercadoPagoSignature({ secret, signature: `ts=${ts},v1=${v1}`, requestId, dataId: "other" }),
    false,
  );
  assert.equal(await verifyMercadoPagoSignature({ secret: "", signature: `ts=${ts},v1=${v1}`, requestId, dataId }), false);
  assert.equal(await verifyMercadoPagoSignature({ secret, signature: null, requestId, dataId }), false);
});

test("external references carry the companion and the plan", () => {
  assert.deepEqual(parseExternalReference("abc:amigo"), { companionId: "abc", plan: "amigo" });
  assert.deepEqual(parseExternalReference("abc"), { companionId: "abc", plan: "" });
});

test("the first-conversation prompt is localized and names the three plans", () => {
  for (const locale of ["es", "en", "fr", "it", "pt"] as const) {
    const text = firstConversationPrompt(locale);
    assert.ok(text.length > 100);
    assert.ok(BILLING_COPY[locale].promptTitle.length > 0);
  }
  assert.match(firstConversationPrompt("es"), /Compañero/);
  assert.match(firstConversationPrompt("es"), /Hermano/);
  assert.match(firstConversationPrompt("en"), /Partner/);
  assert.match(firstConversationPrompt("it"), /Brother/);
});

test("payments stay off until each provider has its key and webhook secret", () => {
  assert.deepEqual(paymentAvailability({}), { stripe: false, mercadopago: false });
  assert.deepEqual(paymentAvailability({ MERCADOPAGO_ACCESS_TOKEN: "t" }), { stripe: false, mercadopago: false });
  const env = {
    STRIPE_SECRET_KEY: "k",
    STRIPE_WEBHOOK_SECRET: "s",
    STRIPE_PRICE_COMPANERO: "a",
    STRIPE_PRICE_AMIGO: "b",
    STRIPE_PRICE_HERMANO: "c",
    MERCADOPAGO_ACCESS_TOKEN: "t",
    MERCADOPAGO_WEBHOOK_SECRET: "s",
  };
  assert.deepEqual(paymentAvailability(env), { stripe: true, mercadopago: true });
  for (const copy of Object.values(BILLING_COPY)) assert.ok(copy.paySoon.length > 10);
});
