import assert from "node:assert/strict";
import test from "node:test";
import { rateLimit } from "../lib/rate-limit";
import {
  REALTIME_URL,
  VOICE_MODEL,
  buildInstructions,
  buildSession,
  cleanMemories,
  cleanName,
  readClientSecret,
} from "../lib/voice-session";

test("instructions stay slow, named, and emergency-aware", () => {
  const text = buildInstructions("Rosa", ["Su nieta se llama Luz"]);
  assert.match(text, /Rosa/);
  assert.match(text, /Luz/);
  assert.match(text, /131/);
  assert.match(text, /No diagnosticas/);
  assert.doesNotMatch(text, /XAI_API_KEY/);
});

test("session uses Grok Voice 3 via the latest alias, slower speech, and Spanish", () => {
  const session = buildSession("Rosa", ["Luz"]);
  assert.equal(session.voice, "eve");
  assert.equal(session.audio.output.speed, 0.85);
  assert.equal(session.audio.input.format.rate, 24000);
  assert.equal(session.audio.output.format.type, "audio/pcm");
  assert.equal(session.audio.input.transcription.language_hint, "es-MX");
  assert.equal(session.tools[0]?.name, "guardar_recuerdo");
  assert.equal(VOICE_MODEL, "grok-voice-latest");
  assert.match(REALTIME_URL, /^wss:\/\/api\.grok\.com\/v1\/realtime\?model=grok-voice-latest$/);
});

test("client secret reader accepts only the documented token shape", () => {
  assert.deepEqual(
    readClientSecret({ value: "xai-realtime-client-secret-abc", expires_at: 123 }),
    { token: "xai-realtime-client-secret-abc", expiresAt: 123 },
  );
  assert.equal(readClientSecret({ error: "bad key" }), null);
  assert.equal(readClientSecret({ value: "short", expires_at: 1 }), null);
});

test("name and memories are bounded", () => {
  assert.equal(cleanName("  Ana\nMaria  "), "AnaMaria");
  assert.equal(cleanName("x".repeat(80)).length, 40);
  assert.deepEqual(cleanMemories(["  el té  ", "", { body: "la plaza" }, 4]), [
    "el té",
    "la plaza",
  ]);
});

test("voice minting is limited per key", () => {
  const key = `test:${Date.now()}`;
  assert.equal(rateLimit(key, 2, 60_000).ok, true);
  assert.equal(rateLimit(key, 2, 60_000).ok, true);
  assert.equal(rateLimit(key, 2, 60_000).ok, false);
});
