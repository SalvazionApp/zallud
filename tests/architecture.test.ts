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

test("the browser may use the microphone and Grok Voice, and nothing else invasive", () => {
  const policy = SECURITY_HEADERS.find((header) => header.key === "Permissions-Policy");
  const csp = SECURITY_HEADERS.find((header) => header.key === "Content-Security-Policy");
  assert.ok(policy?.value.includes("microphone=(self)"));
  assert.ok(policy?.value.includes("camera=()"));
  assert.ok(csp?.value.includes("wss://api.grok.com"));
  assert.ok(csp?.value.includes("https://api.grok.com"));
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
});
