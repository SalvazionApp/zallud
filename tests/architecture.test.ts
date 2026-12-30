import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { GET } from "../app/api/health/route";
import { SECURITY_HEADERS } from "../lib/security-headers";

test("health is a liveness probe with no store", async () => {
  const res = GET();
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.deepEqual(await res.json(), {
    ok: true,
    service: "zallud",
    check: "liveness",
  });
  const source = readFileSync(new URL("../app/api/health/route.ts", import.meta.url), "utf8");
  assert.doesNotMatch(source, /supabase|XAI_API_KEY/i);
});

test("the public site is www.zallud.com", () => {
  const layout = ["../app/(site)/layout.tsx", "../components/RootShell.tsx" ].map((f) => readFileSync(new URL(f, import.meta.url), "utf8")).join("\n");
  const config = readFileSync(new URL("../next.config.ts", import.meta.url), "utf8");
  assert.match(layout, /https:\/\/www\.zallud\.com/);
  assert.match(config, /www\.zallud\.com/);
  assert.match(config, /value: "zallud\.com"/);
});

test("the browser may use the microphone, location for language, and Grok Voice", () => {
  const policy = SECURITY_HEADERS.find((header) => header.key === "Permissions-Policy");
  const csp = SECURITY_HEADERS.find((header) => header.key === "Content-Security-Policy");
  assert.ok(policy?.value.includes("microphone=(self)"));
  assert.ok(policy?.value.includes("geolocation=(self)"));
  assert.ok(policy?.value.includes("camera=()"));
  assert.ok(policy?.value.includes("payment=()"));
  assert.ok(csp?.value.includes("wss://api.grok.com"));
  assert.ok(csp?.value.includes("https://api.grok.com"));
  const layout = ["../app/(site)/layout.tsx", "../components/RootShell.tsx" ].map((f) => readFileSync(new URL(f, import.meta.url), "utf8")).join("\n");
  assert.match(layout, /x-vercel-ip-country/);
  assert.match(layout, /resolveRequestLocale/);
});

test("the voice route does not return the upstream body", () => {
  const source = readFileSync(
    new URL("../app/api/voice/session/route.ts", import.meta.url),
    "utf8",
  );
  assert.match(source, /readClientSecret/);
  assert.match(source, /process\.env\.XAI_API_KEY/);
  assert.doesNotMatch(source, /upstream\.text\(/);
  assert.doesNotMatch(source, /JSON\.stringify\(upstream/);
  const limitAt = source.indexOf("loadAccess");
  const mintAt = source.lastIndexOf("CLIENT_SECRETS_URL");
  assert.ok(limitAt > 0 && mintAt > limitAt);
  assert.match(source, /limited/);
});

test("billing stays on the server and does not echo the provider", () => {
  const files = [
    "../app/api/billing/stripe/route.ts",
    "../app/api/billing/mercadopago/route.ts",
    "../app/api/billing/stripe/webhook/route.ts",
    "../app/api/billing/mercadopago/webhook/route.ts",
  ];
  for (const file of files) {
    const source = readFileSync(new URL(file, import.meta.url), "utf8");
    assert.doesNotMatch(source, /upstream\.text\(/);
    assert.doesNotMatch(source, /JSON\.stringify\(body/);
    assert.doesNotMatch(source, /return Response\.json\(event/);
  }
  const stripeHook = readFileSync(
    new URL("../app/api/billing/stripe/webhook/route.ts", import.meta.url),
    "utf8",
  );
  assert.match(stripeHook, /constructEvent/);
  const screen = readFileSync(new URL("../components/Companion.tsx", import.meta.url), "utf8");
  const words = readFileSync(new URL("../lib/copy.ts", import.meta.url), "utf8");
  const flags = readFileSync(new URL("../components/LanguageSwitcher.tsx", import.meta.url), "utf8");
  assert.match(words, /¡Conversemos!/);
  assert.match(words, /Compañía y cuidado por voz/);
  assert.match(words, /para personas mayores/);
  assert.match(words, /Company and care by voice/);
  assert.match(words, /Compagnie et soin par la voix/);
  assert.match(words, /Compagnia e cura a voce/);
  assert.match(words, /Companhia e cuidado por voz/);
  assert.match(words, /Let's talk!/);
  assert.match(words, /Parlons\u202f!/);
  assert.match(words, /Parliamo!/);
  assert.match(words, /Vamos conversar!/);
  const orb = readFileSync(new URL("../components/VoiceOrb.tsx", import.meta.url), "utf8");
  assert.match(screen, /VoiceOrb/);
  assert.match(orb, /\/logo\.png/);
  assert.match(orb, /dist <= keep/);
  assert.doesNotMatch(orb, /logo\.webp/);
  assert.doesNotMatch(orb, /light < 28/);
  assert.match(screen, /LanguageSwitcher/);
  assert.match(screen, /promiseLines/);
  const styles = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.match(styles, /--invite-width: 18\.75rem/);
  assert.match(styles, /white-space: nowrap/);
  assert.match(styles, /height: 100dvh/);
  assert.match(styles, /100dvh - 17\.75rem/);
  assert.match(flags, /\/flags\/\$\{meta\.flag\}\.svg/);
  assert.doesNotMatch(screen, /Si tienes una emergencia, llama al 911/);
  assert.doesNotMatch(screen, /Entrar con Gmail|Pagar con tarjeta|O escríbeme/);
  assert.doesNotMatch(screen, /SERVICE_ROLE|XAI_API_KEY|STRIPE_SECRET|MERCADOPAGO_ACCESS/);
  assert.match(screen, /abrir_cuenta/);
  const account = readFileSync(new URL("../components/AccountForm.tsx", import.meta.url), "utf8");
  assert.match(account, /GoogleSignInButton/);
  assert.match(account, /type="password"/);
  const care = readFileSync(new URL("../components/CareBoard.tsx", import.meta.url), "utf8");
  assert.match(care, /\/api\/care\/join/);
  assert.match(care, /embedded/);
  assert.doesNotMatch(screen, /\/cuidado/);
});

test("install icons fill the square and stay on a black background", () => {
  const manifest = readFileSync(new URL("../public/manifest.webmanifest", import.meta.url), "utf8");
  const layout = ["../app/(site)/layout.tsx", "../components/RootShell.tsx" ].map((f) => readFileSync(new URL(f, import.meta.url), "utf8")).join("\n");
  assert.match(manifest, /"background_color": "#000000"/);
  assert.match(manifest, /"purpose": "maskable"/);
  assert.match(manifest, /\/icon-maskable-512\.png/);
  assert.match(layout, /\/icon-512\.png/);
  assert.match(layout, /\/apple-touch-icon\.png/);
  assert.match(layout, /<link rel="manifest" href="\/manifest\.webmanifest" \/>/);
  assert.match(layout, /<link rel="apple-touch-icon" href="\/apple-touch-icon\.png\?v=4" sizes="180x180" \/>/);
  assert.match(manifest, /\/apple-touch-icon\.png\?v=4/);
  assert.match(manifest, /\/icon-maskable-512\.png\?v=4/);
});

test("the five Kaenz flags are the language switch", () => {
  const locale = readFileSync(new URL("../lib/locale.ts", import.meta.url), "utf8");
  assert.match(locale, /"en", "es", "fr", "it", "pt"/);
  for (const flag of ["usa", "spain", "france", "italy", "brazil"]) {
    const svg = readFileSync(new URL(`../public/flags/${flag}.svg`, import.meta.url), "utf8");
    assert.match(svg, /<svg/);
  }
});
