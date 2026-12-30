import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createHash } from "node:crypto";
import { cleanPassword } from "../lib/plan";
import {
  afterGoogleSignIn,
  cleanIdToken,
  cleanNonce,
  gisButtonOptions,
  gisOriginAllowed,
  gisWidth,
  googleClientId,
  makeNonce,
  sameOriginRequest,
} from "../lib/google-gis";
import { SECURITY_HEADERS } from "../lib/security-headers";

test("a password needs eight characters and stays off the logs", () => {
  assert.equal(cleanPassword("1234567"), "");
  assert.equal(cleanPassword("12345678"), "12345678");
  assert.equal(cleanPassword("x".repeat(73)), "");
  assert.equal(cleanPassword("clave\nsecreta"), "");
  assert.equal(cleanPassword(12), "");
});

test("signup and login stay on the server and never echo the password", () => {
  const files = ["../app/api/auth/signup/route.ts", "../app/api/auth/login/route.ts"];
  for (const file of files) {
    const source = readFileSync(new URL(file, import.meta.url), "utf8");
    assert.match(source, /Cache-Control/);
    assert.doesNotMatch(source, /JSON\.stringify\(body/);
    assert.doesNotMatch(source, /console\.(error|log)\([^)]*password/);
    assert.doesNotMatch(source, /created\.error\.message/);
    assert.doesNotMatch(source, /signed\.error\.message/);
  }
  const signup = readFileSync(new URL("../app/api/auth/signup/route.ts", import.meta.url), "utf8");
  assert.match(signup, /admin\.generateLink/);
  assert.match(signup, /type: "signup"/);
  assert.match(signup, /sendAccountMail\("confirm"/);
  assert.doesNotMatch(signup, /email_confirm: true/);
  assert.doesNotMatch(signup, /signInWithPassword/);
  const login = readFileSync(new URL("../app/api/auth/login/route.ts", import.meta.url), "utf8");
  assert.match(login, /signInWithPassword/);
  const screen = readFileSync(new URL("../components/AccountForm.tsx", import.meta.url), "utf8");
  assert.match(screen, /\/api\/auth\/google/);
  assert.match(screen, /\/api\/auth\/signup/);
  assert.match(screen, /\/api\/auth\/login/);
  assert.match(screen, /type="password"/);
  assert.doesNotMatch(screen, /SERVICE_ROLE|XAI_API_KEY/);
});

test("social login: allowlist google/facebook/azure/x and buttons hidden unless flagged", () => {
  const route = readFileSync(new URL("../app/api/auth/oauth/route.ts", import.meta.url), "utf8");
  assert.match(route, /\["google", "facebook", "azure", "x"\]/);
  assert.match(route, /status: 400/);
  assert.match(route, /scopes = "email openid profile"/);
  const buttons = readFileSync(new URL("../components/SocialSignInButtons.tsx", import.meta.url), "utf8");
  assert.match(buttons, /NEXT_PUBLIC_AUTH_FACEBOOK === "1"/);
  assert.match(buttons, /NEXT_PUBLIC_AUTH_MICROSOFT === "1"/);
  assert.match(buttons, /params\.get\("fb"\) === "1"/);
  assert.match(buttons, /params\.get\("ms"\) === "1"/);
  assert.match(buttons, /NEXT_PUBLIC_AUTH_X === "1"/);
  assert.match(buttons, /params\.get\("x"\) === "1"/);
  const screen = readFileSync(new URL("../components/AccountForm.tsx", import.meta.url), "utf8");
  assert.match(screen, /SocialSignInButtons/);
  assert.match(screen, /\/api\/auth\/google/);
});

test("google GIS: hashed nonce, dark official button, allowed origins and same destination", async () => {
  const nonce = await makeNonce();
  assert.equal(cleanNonce(nonce.raw), nonce.raw);
  assert.equal(nonce.hashed, createHash("sha256").update(nonce.raw).digest("hex"));
  assert.notEqual((await makeNonce()).raw, nonce.raw);
  assert.equal(cleanNonce("short"), "");
  assert.equal(cleanIdToken("a.b.c"), "a.b.c");
  assert.equal(cleanIdToken("nope"), "");
  assert.equal(cleanIdToken(5), "");
  assert.match(googleClientId(""), /^941925962721-.+\.apps\.googleusercontent\.com$/);
  assert.equal(googleClientId("bad"), googleClientId(""));
  assert.ok(gisOriginAllowed("https://www.zallud.com"));
  assert.ok(gisOriginAllowed("https://zallud.com"));
  assert.ok(!gisOriginAllowed("https://example.com"));
  assert.equal(gisWidth(900), 400);
  assert.equal(gisWidth(100), 200);
  const opts = gisButtonOptions("pt", 340);
  assert.equal(opts.theme, "filled_black");
  assert.equal(opts.text, "continue_with");
  assert.equal(opts.locale, "pt-BR");
  assert.equal(afterGoogleSignIn("/"), "/app?aviso=hola");
  assert.equal(afterGoogleSignIn("/cuidado"), "/cuidado");
  assert.ok(sameOriginRequest("https://www.zallud.com", "www.zallud.com"));
  assert.ok(!sameOriginRequest("https://evil.example", "www.zallud.com"));
  assert.ok(!sameOriginRequest(null, "www.zallud.com"));
});

test("google GIS: the exchange stays on the server and CSP allows only the GIS paths", () => {
  const route = readFileSync(new URL("../app/api/auth/google/id-token/route.ts", import.meta.url), "utf8");
  assert.match(route, /signInWithIdToken\(\{ provider: "google", token, nonce \}\)/);
  assert.match(route, /await actor\(\)/);
  assert.match(route, /rateLimit/);
  assert.doesNotMatch(route, /error\.message|SERVICE_ROLE/);
  const button = readFileSync(new URL("../components/GoogleSignInButton.tsx", import.meta.url), "utf8");
  assert.match(button, /nonce: nonce\.hashed/);
  assert.match(button, /nonce\.raw/);
  assert.doesNotMatch(button, /supabase\.co|createBrowserClient/);
  const screen = readFileSync(new URL("../components/AccountForm.tsx", import.meta.url), "utf8");
  assert.match(screen, /\/api\/auth\/google\/id-token/);
  const csp = SECURITY_HEADERS.find((h) => h.key === "Content-Security-Policy")?.value || "";
  assert.match(csp, /script-src [^;]*https:\/\/accounts\.google\.com\/gsi\/client/);
  assert.match(csp, /frame-src 'self' https:\/\/accounts\.google\.com\/gsi\//);
  assert.match(csp, /frame-ancestors 'none'/);
});

test("the voice command for Gmail opens /account, where the Google button is", async () => {
  const { copy } = await import("../lib/copy");
  const home = readFileSync(new URL("../components/Companion.tsx", import.meta.url), "utf8");
  const button = readFileSync(new URL("../components/GoogleSignInButton.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(home, /\/api\/auth\/google/);
  assert.match(home, /entrar_gmail[\s\S]{0,300}lines\.gmailOpen,\s*leaveUrl: `\$\{window\.location\.origin\}\/account`/);
  const labels = { es: "Continuar con Google", en: "Continue with Google", fr: "Continuer avec Google", it: "Continua con Google", pt: "Continuar com o Google" } as const;
  for (const [locale, label] of Object.entries(labels)) {
    assert.ok(button.includes(label));
    assert.ok(copy[locale as keyof typeof labels].gmailOpen.includes(label));
  }
});
