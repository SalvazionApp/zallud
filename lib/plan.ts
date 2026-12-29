export const SANTIAGO = "America/Santiago";

export function isPremium(until: string | null | undefined, now = Date.now()): boolean {
  if (!until) return false;
  const time = Date.parse(until);
  return Number.isFinite(time) && time > now;
}

export function cleanEmail(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const email = raw.trim().toLowerCase();
  if (email.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "";
  return email;
}

export function cleanPassword(raw: unknown): string {
  if (typeof raw !== "string") return "";
  if (raw.length < 8 || raw.length > 72) return "";
  if (/[\u0000-\u001f]/.test(raw)) return "";
  return raw;
}

function zoneParts(timeZone: string, date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(date);
  const read = (type: string) => parts.find((part) => part.type === type)?.value || "0";
  let hour = Number(read("hour"));
  if (hour === 24) hour = 0;
  return {
    year: Number(read("year")),
    month: Number(read("month")),
    day: Number(read("day")),
    hour,
    minute: Number(read("minute")),
    second: Number(read("second")),
  };
}

export function dayStartMs(timeZone: string, now = new Date()): number {
  const zone = zoneParts(timeZone, now);
  const zonedAsUtc = Date.UTC(zone.year, zone.month - 1, zone.day, zone.hour, zone.minute, zone.second);
  const offset = zonedAsUtc - now.getTime();
  return Date.UTC(zone.year, zone.month - 1, zone.day, 0, 0, 0) - offset;
}

export function santiagoDay(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: SANTIAGO,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function sessionSeconds(
  startedAt: string,
  endedAt: string | null,
  windowStart: number,
  now: number,
): number {
  const start = Date.parse(startedAt);
  const end = endedAt ? Date.parse(endedAt) : now;
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 0;
  const from = Math.max(start, windowStart);
  const to = Math.min(end, now);
  return Math.max(0, Math.round((to - from) / 1000));
}

export function extendPremium(now = Date.now()): string {
  return new Date(now + 32 * 24 * 60 * 60 * 1000).toISOString();
}

/** Start of the current calendar month in the given time zone, as epoch ms. */
export function monthStartMs(timeZone: string, now = new Date()): number {
  const zone = zoneParts(timeZone, now);
  const zonedAsUtc = Date.UTC(zone.year, zone.month - 1, zone.day, zone.hour, zone.minute, zone.second);
  const offset = zonedAsUtc - now.getTime();
  return Date.UTC(zone.year, zone.month - 1, 1, 0, 0, 0) - offset;
}
