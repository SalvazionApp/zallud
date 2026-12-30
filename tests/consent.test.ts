import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CONSENT_MAX_AGE, CONSENT_VERSION, consentSubject, consentValid, decodeConsent, encodeConsent, makeConsent } from "../lib/consent";
import { CONSENT_COPY } from "../lib/consent-copy";
import { LEGAL_DRAFT, PRIVACY_MD, PRIVACY_MD_BY_LOCALE, TERMS_MD, TERMS_MD_BY_LOCALE } from "../lib/legal-content";
import { LOCALES } from "../lib/locale";

test("consent round-trips, keeps the optional improve flag and is bound to version, age and subject", () => {
  const subject = consentSubject(true, "Ana@Example.com");
  assert.equal(subject, consentSubject(true, "ana@example.com"));
  const record = makeConsent(subject, "es");
  assert.equal(record.improve, false);
  assert.deepEqual(decodeConsent(encodeConsent(record)), record);
  const improved = makeConsent(subject, "es", true);
  assert.equal(improved.improve, true);
  assert.deepEqual(decodeConsent(encodeConsent(improved)), improved);
  assert.ok(consentValid(record, subject));
  assert.ok(consentValid(improved, subject), "optional flag never blocks the service");
  assert.ok(!consentValid(record, "anon"));
  assert.ok(!consentValid({ ...record, version: "2026-12-29" }, subject), "old consent version is asked again");
  for (const who of [subject, "anon"]) {
    const old = { ...makeConsent(who, "es", true), version: "2026-12-29.2" };
    assert.ok(!consentValid(decodeConsent(encodeConsent(old)), who), "previous legal version requires new consent");
  }
  assert.ok(!consentValid(record, subject, Date.now() + (CONSENT_MAX_AGE + 60) * 1000));
  assert.equal(decodeConsent("garbage"), null);
  assert.equal(decodeConsent([CONSENT_VERSION, String(Date.now()), "es", subject].join("~")), null);
  assert.ok(!consentValid(null));
});

test("every language has consent copy, including the optional improve checkbox", () => {
  for (const locale of LOCALES) {
    const c = CONSENT_COPY[locale];
    assert.equal(c.points.length, 5);
    for (const key of ["checkImprove", "improveOn", "improveOff", "withdrawImprove", "improveWithdrawn"] as const) {
      assert.ok(c[key].length > 10, locale + " " + key);
    }
    assert.ok(!c.points.join(" ").match(/sin cuenta|without an account|sans compte|senza un account|sem conta/));
  }
  assert.match(CONSENT_COPY.es.checkData, /^Acepto/);
  assert.match(CONSENT_COPY.es.checkImprove, /^\(Opcional\)/);
});

test("every write route checks consent", () => {
  for (const route of ["voice/session", "sessions", "turns", "memories", "companion"]) {
    assert.match(readFileSync(new URL("../app/api/" + route + "/route.ts", import.meta.url), "utf8"), /hasConsent\(access\)/);
  }
});

test("consent is recorded on the server and anonymous visitors are asked for an account first", () => {
  const server = readFileSync(new URL("../lib/consent-server.ts", import.meta.url), "utf8");
  assert.match(server, /from\("consents"\)/);
  const voice = readFileSync(new URL("../app/api/voice/session/route.ts", import.meta.url), "utf8");
  assert.ok(voice.indexOf("if (!access.signedIn)") < voice.indexOf("hasConsent(access)"));
});

test("legal texts are final and match the new plans and entity", () => {
  assert.equal(LEGAL_DRAFT, false);
  for (const price of ["US$39", "US$79", "US$119"]) assert.ok(TERMS_MD.includes(price));
  for (const locale of ["es", "en", "fr", "it", "pt"] as const) {
    assert.ok(!/CLP|\bpesos\b|\b133\b/i.test(TERMS_MD_BY_LOCALE[locale] + PRIVACY_MD_BY_LOCALE[locale]));
    assert.ok(TERMS_MD_BY_LOCALE[locale].includes("911"));
  }
  for (const md of [PRIVACY_MD, TERMS_MD]) {
    assert.ok(md.includes("**Fecha de vigencia:** 30 de diciembre de 2026"));
    assert.ok(md.includes("**Versión:** " + CONSENT_VERSION + "."));
    assert.ok(!/[[\]]|borrador|PENDIENTE/i.test(md.replace(/\[[^\]]+\]\([^)]+\)/g, "")));
    assert.ok(!/Premium|19 dólares|Plan Gratis|15 minutos al día/.test(md));
    assert.ok(md.includes("Salvazion, Inc."));
    assert.equal(md.split("Cancún").length - 1, 1, "SpA address only in the Mercado Pago clause");
    const spa = md.split("\n").filter((l) => l.includes("Salvazion SpA"));
    for (const l of spa) assert.match(l, /Mercado Pago/);
  }
  for (const plan of ["Compañero", "Amigo", "Hermano"]) assert.ok(TERMS_MD.includes(plan));
  assert.ok(TERMS_MD.includes("muestra gratis de 3 días"));
});
