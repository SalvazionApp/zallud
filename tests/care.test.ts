import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { cleanCareCode, cleanCareNote, makeCareCode, safeCareNext } from "../lib/care-code";
import { careCopy } from "../lib/care-copy";
import { digestCall } from "../lib/care-digest";
import { LOCALES } from "../lib/locale";

test("a family code is short, readable, and cleaned before lookup", () => {
  const code = makeCareCode();
  assert.equal(code.length, 6);
  assert.equal(cleanCareCode(code.toLowerCase()), code);
  assert.equal(cleanCareCode("ab-12"), "");
  assert.equal(cleanCareCode("OOOOOO"), "");
  assert.equal(cleanCareNote("  Llamar mañana  "), "Llamar mañana");
  assert.equal(cleanCareNote(""), "");
  assert.equal(safeCareNext("/cuidado"), "/cuidado");
  assert.equal(safeCareNext("https://evil.example"), "/");
});

test("a conversation yields a summary, topics, and care mentions without diagnosing", () => {
  const digest = digestCall([
    { role: "user", text: "Hoy me duele la rodilla y estoy sola. Mi hija viene el domingo." },
    { role: "assistant", text: "Siento que te duela. ¿Quieres que recordemos a tu hija?" },
    { role: "user", text: "Me llamo Rosa y vivo en Ñuñoa." },
  ]);
  assert.match(digest.summary, /duele la rodilla/);
  assert.ok(digest.topics.includes("health"));
  assert.ok(digest.topics.includes("mood"));
  assert.ok(digest.topics.includes("family"));
  assert.ok(digest.flags.includes("pain"));
  assert.ok(digest.flags.includes("loneliness"));
  assert.ok(digest.facts.some((fact) => /Rosa/.test(fact)));
  assert.doesNotMatch(digest.summary, /diagnóstico|dosis|receta/i);
});

test("the caregiver board stays off the voice home and keeps secrets on the server", () => {
  const home = readFileSync(new URL("../components/Companion.tsx", import.meta.url), "utf8");
  const board = readFileSync(new URL("../components/CareBoard.tsx", import.meta.url), "utf8");
  const account = readFileSync(new URL("../components/AccountForm.tsx", import.meta.url), "utf8");
  const schema = readFileSync(new URL("../supabase/schema.sql", import.meta.url), "utf8");
  assert.doesNotMatch(home, /\/cuidado|Cuidado familiar|Entrar con Gmail/);
  assert.match(board, /\/api\/care/);
  assert.match(board, /needStore/);
  assert.match(account, /\/cuidado/);
  assert.match(account, /familyCode/);
  assert.match(schema, /care_invites/);
  assert.match(schema, /care_links/);
  assert.match(schema, /care_notes/);
  assert.doesNotMatch(board, /SERVICE_ROLE|XAI_API_KEY/);
  for (const locale of LOCALES) {
    assert.ok(careCopy[locale].title.length > 3);
    assert.ok(careCopy[locale].disclaimer.length > 8);
    assert.equal(careCopy[locale].topic.family.length > 2, true);
  }
});
