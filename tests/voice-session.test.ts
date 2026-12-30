import assert from "node:assert/strict";
import test from "node:test";
import { rateLimit } from "../lib/rate-limit";
import {
  VOICE_AGENT_ID,
  VOICE_MODEL,
  buildInstructions,
  buildSession,
  cleanMemories,
  cleanName,
  pickCustomVoice,
  readAgentId,
  readClientSecret,
  readVoiceId,
  realtimeUrl,
} from "../lib/voice-session";

test("instructions stay slow, named, and emergency-aware", () => {
  const text = buildInstructions("Rosa", ["Su nieta se llama Luz"]);
  assert.match(text, /Rosa/);
  assert.match(text, /Luz/);
  assert.match(text, /911/);
  assert.match(text, /No diagnosticas/);
  assert.match(text, /muestra gratis de 3 días/);
  assert.match(text, /Compañero, 39 dólares al mes/);
  assert.doesNotMatch(text, /Premium/);
  assert.match(text, /No ofrezcas una cuenta ni un pago en el saludo/);
  assert.doesNotMatch(text, /XAI_API_KEY/);
});

test("session uses the Zallud agent, slower speech, and Spanish", () => {
  const session = buildSession("Rosa", ["Luz"]);
  assert.equal(VOICE_AGENT_ID, "agent_U4xK5u0TBxSo7opn");
  assert.equal(session.agent_id, VOICE_AGENT_ID);
  assert.equal("voice" in session, false);
  assert.equal(buildSession("Rosa", [], "zallud01").voice, "zallud01");
  assert.equal(session.audio.output.speed, 0.85);
  assert.equal(session.audio.input.format.rate, 24000);
  assert.equal(session.audio.output.format.type, "audio/pcm");
  assert.equal(session.audio.input.transcription.language_hint, "es-MX");
  const english = buildSession("Rosa", ["Luz"], null, VOICE_AGENT_ID, undefined, "en");
  assert.equal(english.audio.input.transcription.language_hint, "en");
  assert.match(english.instructions, /Speak English/);
  assert.match(english.instructions, /911/);
  const portuguese = buildSession("Rosa", [], null, VOICE_AGENT_ID, undefined, "pt");
  assert.equal(portuguese.audio.input.transcription.language_hint, "pt-BR");
  assert.deepEqual(
    session.tools.map((tool) => ("name" in tool ? tool.name : tool.type)),
    ["guardar_nombre", "guardar_recuerdo", "entrar_gmail", "abrir_cuenta", "abrir_pago", "web_search"],
  );
  assert.equal(VOICE_MODEL, "grok-voice-latest");
  assert.equal(
    realtimeUrl(),
    `wss://api.grok.com/v1/realtime?model=grok-voice-latest&agent_id=${VOICE_AGENT_ID}`,
  );
  assert.equal(readAgentId("agent_otherAgent123"), "agent_otherAgent123");
  assert.equal(readAgentId("nope"), VOICE_AGENT_ID);
});

test("the custom voice named Zallud is chosen by its 8-character id", () => {
  assert.equal(
    pickCustomVoice({
      voices: [
        { voice_id: "evevoice", name: "Eve" },
        { voice_id: "abcd1234", name: " zallud " },
      ],
    }),
    "abcd1234",
  );
  assert.equal(pickCustomVoice({ voices: [{ voice_id: "not-an-id", name: "Zallud" }] }), null);
  assert.equal(pickCustomVoice({ voices: [] }), null);
  assert.equal(readVoiceId("ABCD1234"), "abcd1234");
  assert.equal(readVoiceId("eve"), null);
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
