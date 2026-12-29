import assert from "node:assert/strict";
import test from "node:test";
import {
  SANTIAGO,
  cleanEmail,
  dayStartMs,
  extendPremium,
  isPremium,
  santiagoDay,
  sessionSeconds,
  monthStartMs,
} from "../lib/plan";

const NOON = new Date("2026-12-18T15:00:00.000Z");

test("a premium window is open only while the date is still ahead", () => {
  const now = Date.parse("2026-12-18T15:00:00.000Z");
  assert.equal(isPremium(null, now), false);
  assert.equal(isPremium("not-a-date", now), false);
  assert.equal(isPremium("2026-12-18T14:59:00.000Z", now), false);
  assert.equal(isPremium("2026-12-18T15:00:00.000Z", now), false);
  assert.equal(isPremium("2026-12-19T15:00:00.000Z", now), true);
});

test("email is trimmed, lowercased, and rejected when it is not an address", () => {
  assert.equal(cleanEmail("  Ana@Correo.com "), "ana@correo.com");
  assert.equal(cleanEmail("ana"), "");
  assert.equal(cleanEmail("ana @correo.com"), "");
  assert.equal(cleanEmail(12), "");
});

test("the Santiago day starts at local midnight", () => {
  assert.equal(santiagoDay(NOON), "2026-12-18");
  const start = dayStartMs(SANTIAGO, NOON);
  assert.equal(santiagoDay(new Date(start)), "2026-12-18");
  assert.notEqual(santiagoDay(new Date(start - 1)), "2026-12-18");
  assert.ok(start <= NOON.getTime());
  assert.ok(start + 24 * 60 * 60 * 1000 > NOON.getTime());
});

test("session time counts only the overlap with the day window", () => {
  const start = Date.parse("2026-12-18T02:00:00.000Z");
  const now = Date.parse("2026-12-18T15:00:00.000Z");
  assert.equal(sessionSeconds("2026-12-18T14:00:00.000Z", "2026-12-18T14:00:10.000Z", start, now), 10);
  assert.equal(sessionSeconds("2026-12-18T01:00:00.000Z", "2026-12-18T03:00:00.000Z", start, now), 3600);
  assert.equal(sessionSeconds("2026-12-18T14:59:50.000Z", null, start, now), 10);
  assert.equal(sessionSeconds("nope", null, start, now), 0);
  assert.equal(sessionSeconds("2026-12-18T16:00:00.000Z", "2026-12-18T17:00:00.000Z", start, now), 0);
});

test("a paid month is held for thirty-two days", () => {
  const now = Date.parse("2026-12-18T15:00:00.000Z");
  assert.equal(extendPremium(now), new Date(now + 32 * 24 * 60 * 60 * 1000).toISOString());
});

test("the Santiago month starts at local midnight on the first day", () => {
  const start = monthStartMs(SANTIAGO, NOON);
  const label = new Intl.DateTimeFormat("en-CA", {
    timeZone: SANTIAGO,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).format(new Date(start));
  assert.equal(label, "2026-12-01, 00");
  assert.ok(start < NOON.getTime());
});
