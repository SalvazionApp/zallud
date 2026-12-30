import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { LOCALES } from "../lib/locale";
import {
  DEVICE_COOKIE,
  guestLimitsFromEnv,
  hashClientIp,
  signDeviceId,
  verifyDeviceCookie,
} from "../lib/guest-trial";
import {
  cleanLoginCode,
  generateLoginCode,
  hashLoginCode,
  loginCodeMail,
} from "../lib/email-code";
import { GUEST_COPY } from "../lib/guest-copy";
import { buildInstructions, guestInviteInstruction } from "../lib/voice-session";
import { PRIVACY_MD_BY_LOCALE, TERMS_MD_BY_LOCALE } from "../lib/legal-content";

test("signed device cookie verifies valid token, rejects tamper, and fails closed without secret", () => {
  const env = { GUEST_COOKIE_SECRET: "test-guest-secret-key-1234567890" };
  const id = "11111111-2222-4333-8444-555555555555";
  const signed = signDeviceId(id, env);
  assert.ok(signed && signed.startsWith(id + "."));
  assert.equal(verifyDeviceCookie(signed, env), id);
  assert.equal(verifyDeviceCookie(signed.slice(0, -1) + (signed.endsWith("a") ? "b" : "a"), env), null);
  assert.equal(verifyDeviceCookie("not-a-uuid.abcdef", env), null);
  assert.equal(verifyDeviceCookie(undefined, env), null);
  assert.equal(DEVICE_COOKIE, "zallud_device");

  assert.equal(signDeviceId(id, {}), null, "must fail closed without secret");
  assert.equal(verifyDeviceCookie(signed, {}), null, "must fail closed without secret");
});

test("guest limits from env default safely and clamp upper bounds", () => {
  assert.deepEqual(guestLimitsFromEnv({}), {
    durationSeconds: 300,
    dailyCap: 100,
    ipCap: 3,
  });
  assert.deepEqual(
    guestLimitsFromEnv({
      GUEST_TRIAL_SECONDS: "9999",
      GUEST_DAILY_CAP: "50",
      GUEST_IP_DAILY_CAP: "2",
    }),
    {
      durationSeconds: 300,
      dailyCap: 50,
      ipCap: 2,
    },
  );
});

test("IP hashing is deterministic, never returns raw IP, and fails closed without secret", () => {
  const env = { GUEST_COOKIE_SECRET: "test-guest-secret-key-1234567890" };
  const h1 = hashClientIp("203.0.113.42", env);
  const h2 = hashClientIp("203.0.113.42", env);
  const h3 = hashClientIp("203.0.113.43", env);
  assert.ok(h1 && h1.length === 64);
  assert.equal(h1, h2);
  assert.notEqual(h1, h3);
  assert.ok(!h1.includes("203.0.113.42"));
  assert.equal(hashClientIp("203.0.113.42", {}), null);
});

test("OTP email code generation, cleaning, hashing and 5-language email work", () => {
  const env = { GUEST_COOKIE_SECRET: "test-guest-secret-key-1234567890" };
  for (let i = 0; i < 20; i++) {
    const code = generateLoginCode();
    assert.match(code, /^\d{6}$/);
  }
  assert.equal(cleanLoginCode(" 482 910 "), "482910");
  assert.equal(cleanLoginCode("482-910"), "482910");
  assert.equal(cleanLoginCode("abc"), "");

  const hA = hashLoginCode("Ana@Example.com", "123456", env);
  const hB = hashLoginCode("ana@example.com", "123456", env);
  const hC = hashLoginCode("ana@example.com", "654321", env);
  assert.ok(hA && hA === hB);
  assert.notEqual(hA, hC);
  assert.equal(hashLoginCode("ana@example.com", "123456", {}), null);

  const mail = loginCodeMail("482910");
  assert.ok(mail.subject.includes("Zallud"));
  assert.ok(mail.text.includes("482 910") || mail.text.includes("482910"));
  assert.ok(mail.html.includes("482 910") || mail.html.includes("482910"));
  // Contains all 5 languages (Spanish first)
  assert.ok(mail.text.indexOf("Tu código para entrar a Zallud") === 0);
  for (const title of [
    "Tu código para entrar a Zallud",
    "Your Zallud sign-in code",
    "Votre code pour entrer sur Zallud",
    "Il tuo codice per entrare su Zallud",
    "Seu código para entrar no Zallud",
  ]) {
    assert.ok(mail.text.includes(title), "missing " + title);
  }
});

test("5-language guest copy, voice brief and voice invitation are complete", () => {
  for (const locale of LOCALES) {
    const g = GUEST_COPY[locale];
    assert.ok(g.guestConsentNote.length > 20, locale + " guestConsentNote");
    assert.ok(g.createFreeAccount.length > 5, locale + " createFreeAccount");
    assert.ok(g.handoffTitle.length > 5, locale + " handoffTitle");
    assert.ok(g.sendCode.length > 5, locale + " sendCode");
    assert.ok(g.familyConsentRule.length > 20, locale + " familyConsentRule");

    const instr = buildInstructions("", [], { access: "guest" }, locale);
    assert.ok(instr.includes("5"), locale + " guest instructions mention 5 min");
    const invite = guestInviteInstruction(locale);
    assert.ok(invite.length > 40, locale + " guestInviteInstruction");
  }
});

test("guest trial server enforcement and fail-closed guards exist in API routes", () => {
  const voice = readFileSync(new URL("../app/api/voice/session/route.ts", import.meta.url), "utf8");
  assert.match(voice, /claimGuestTrial/);
  assert.match(voice, /expires_after: { seconds: tokenSeconds }/);
  assert.match(voice, /status: 503/);
  assert.match(voice, /hasConsent\(access\)/);

  const consent = readFileSync(new URL("../app/api/consent/route.ts", import.meta.url), "utf8");
  assert.match(consent, /access\.signedIn \? body\.improve === true : false/);

  const handoff = readFileSync(new URL("../app/api/account/handoff/route.ts", import.meta.url), "utf8");
  assert.match(handoff, /readVerifiedDeviceId/);
  assert.match(handoff, /applyGuestHandoff/);
});

test("legal texts in all 5 languages describe 5-min guest trial, 7-day deletion, zallud_device cookie, and OTP sign-in", () => {
  for (const locale of LOCALES) {
    const priv = PRIVACY_MD_BY_LOCALE[locale];
    const terms = TERMS_MD_BY_LOCALE[locale];
    assert.ok(priv.includes("5 "), locale + " privacy 5 min");
    assert.ok(priv.includes("7 "), locale + " privacy 7 days");
    assert.ok(priv.includes("zallud_device"), locale + " privacy zallud_device");
    assert.ok(terms.includes("5 "), locale + " terms 5 min");
    assert.ok(terms.includes("7 "), locale + " terms 7 days");
    assert.ok(!/Hoy no se puede conversar sin cuenta|Today you cannot talk without an account|Aujourd’hui, il n’est pas possible de converser sans compte|Oggi non si può conversare senza account|Hoje não é possível conversar sem conta/.test(priv), locale + " old privacy line removed");
  }
});
