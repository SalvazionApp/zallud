import assert from "node:assert/strict";
import test from "node:test";
import {
  checkoutUrl,
  mercadoPagoGrantsPremium,
  premiumUntilFromUnix,
  publicOrigin,
  stripeGrantsPremium,
} from "../lib/billing-rules";

test("checkout only accepts an https address", () => {
  assert.equal(checkoutUrl({ url: "https://checkout.stripe.com/c/pay_x" }), "https://checkout.stripe.com/c/pay_x");
  assert.equal(checkoutUrl({ init_point: "https://www.mercadopago.com/checkout" }), "https://www.mercadopago.com/checkout");
  assert.equal(checkoutUrl({ url: "http://checkout.stripe.com/c/pay_x" }), null);
  assert.equal(checkoutUrl({ url: "javascript:alert(1)" }), null);
  assert.equal(checkoutUrl(null), null);
});

test("the return address stays on Zallud", () => {
  assert.equal(publicOrigin("www.zallud.com"), "https://www.zallud.com");
  assert.equal(publicOrigin("zallud.com"), "https://www.zallud.com");
  assert.equal(publicOrigin("localhost:3477"), "http://localhost:3477");
  assert.equal(publicOrigin("127.0.0.1:3000"), "http://127.0.0.1:3000");
  assert.equal(publicOrigin("evil.example"), "https://www.zallud.com");
  assert.equal(publicOrigin(null), "https://www.zallud.com");
});

test("only a live subscription or an authorized Mercado Pago plan is premium", () => {
  assert.equal(stripeGrantsPremium("active"), true);
  assert.equal(stripeGrantsPremium("trialing"), true);
  assert.equal(stripeGrantsPremium("past_due"), false);
  assert.equal(stripeGrantsPremium("canceled"), false);
  assert.equal(mercadoPagoGrantsPremium("authorized"), true);
  assert.equal(mercadoPagoGrantsPremium("pending"), false);
  assert.equal(mercadoPagoGrantsPremium("cancelled"), false);
});

test("a unix period end becomes an instant", () => {
  const seconds = Date.parse("2026-12-18T16:00:00.000Z") / 1000;
  assert.equal(premiumUntilFromUnix(seconds), "2026-12-18T16:00:00.000Z");
  assert.equal(premiumUntilFromUnix(Number.NaN), null);
  assert.equal(premiumUntilFromUnix("1766073600"), null);
});
