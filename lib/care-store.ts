import type { Access } from "./access";
import { cleanCareCode, cleanCareNote, makeCareCode } from "./care-code";
import {
  digestCall,
  isFlag,
  isTopic,
  type CallDigest,
  type CareFlag,
  type CareTopic,
} from "./care-digest";
import { sessionSeconds } from "./plan";
import { getSupabase } from "./supabase";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type CarePerson = { id: string; name: string; own: boolean };
export type CareLine = { role: "user" | "assistant"; text: string };
export type CareCall = {
  id: string;
  startedAt: string;
  seconds: number;
  summary: string;
  topics: CareTopic[];
  flags: CareFlag[];
  facts: string[];
  lines: CareLine[];
};
export type CareNote = { id: string; body: string; createdAt: string; mine: boolean };
export type CareBoard = {
  ready: boolean;
  signedIn: boolean;
  email: string;
  people: CarePerson[];
  person: CarePerson | null;
  invite: string;
  calls: CareCall[];
  memories: string[];
  notes: CareNote[];
  topics: { id: CareTopic; count: number }[];
  flags: { id: CareFlag; count: number }[];
};

function log(route: string) {
  console.error(JSON.stringify({ service: "zallud", route, code: "care" }));
}

function emptyBoard(partial: Partial<CareBoard> = {}): CareBoard {
  return {
    ready: false,
    signedIn: false,
    email: "",
    people: [],
    person: null,
    invite: "",
    calls: [],
    memories: [],
    notes: [],
    topics: [],
    flags: [],
    ...partial,
  };
}

async function companionName(id: string): Promise<string> {
  const db = getSupabase();
  if (!db) return "";
  const { data } = await db.from("companions").select("display_name").eq("id", id).maybeSingle();
  return data?.display_name ? String(data.display_name) : "";
}

export async function refreshSessionDigest(companionId: string, sessionId: string) {
  const db = getSupabase();
  if (!db || !UUID.test(companionId) || !UUID.test(sessionId)) return;
  const { data: turns, error } = await db
    .from("turns")
    .select("role, transcript")
    .eq("session_id", sessionId)
    .eq("companion_id", companionId)
    .order("created_at", { ascending: true })
    .limit(80);
  if (error) {
    log("digest");
    return;
  }
  const digest = digestCall(
    (turns || []).map((row) => ({
      role: row.role === "assistant" ? "assistant" : "user",
      text: String(row.transcript),
    })),
  );
  const { error: saveError } = await db
    .from("voice_sessions")
    .update({
      summary: digest.summary,
      topics: digest.topics,
      care_flags: digest.flags,
      facts: digest.facts,
    })
    .eq("id", sessionId)
    .eq("companion_id", companionId);
  if (saveError) log("digest");
}

export async function inviteCode(access: Access): Promise<{ ready: boolean; code: string }> {
  const db = getSupabase();
  if (!db) return { ready: false, code: "" };
  if (!access.signedIn || !UUID.test(access.id)) return { ready: true, code: "" };
  const { data: existing, error } = await db
    .from("care_invites")
    .select("code")
    .eq("companion_id", access.id)
    .maybeSingle();
  if (error) {
    log("invite");
    return { ready: true, code: "" };
  }
  if (existing?.code) return { ready: true, code: String(existing.code) };
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = makeCareCode();
    const { error: insertError } = await db.from("care_invites").insert({
      companion_id: access.id,
      code,
    });
    if (!insertError) return { ready: true, code };
  }
  log("invite");
  return { ready: true, code: "" };
}

export async function joinCare(access: Access, rawCode: unknown): Promise<{ ok: boolean; error?: string }> {
  const db = getSupabase();
  if (!db) return { ok: false, error: "unavailable" };
  if (!access.signedIn) return { ok: false, error: "account" };
  const code = cleanCareCode(rawCode);
  if (!code) return { ok: false, error: "code" };
  const { data: invite, error } = await db
    .from("care_invites")
    .select("companion_id")
    .eq("code", code)
    .maybeSingle();
  if (error) {
    log("join");
    return { ok: false, error: "unavailable" };
  }
  if (!invite?.companion_id) return { ok: false, error: "code" };
  const companionId = String(invite.companion_id);
  if (companionId === access.id) return { ok: false, error: "self" };
  const { error: linkError } = await db.from("care_links").upsert(
    { caregiver_id: access.id, companion_id: companionId },
    { onConflict: "caregiver_id,companion_id" },
  );
  if (linkError) {
    log("join");
    return { ok: false, error: "unavailable" };
  }
  return { ok: true };
}

async function canSee(caregiverId: string, companionId: string): Promise<boolean> {
  if (caregiverId === companionId) return true;
  const db = getSupabase();
  if (!db) return false;
  const { data, error } = await db
    .from("care_links")
    .select("id")
    .eq("caregiver_id", caregiverId)
    .eq("companion_id", companionId)
    .maybeSingle();
  return !error && !!data;
}

export async function addCareNote(
  access: Access,
  companionId: string,
  rawBody: unknown,
): Promise<{ ok: boolean; error?: string; note?: CareNote }> {
  const db = getSupabase();
  if (!db) return { ok: false, error: "unavailable" };
  if (!access.signedIn) return { ok: false, error: "account" };
  if (!UUID.test(companionId)) return { ok: false, error: "invalid" };
  const body = cleanCareNote(rawBody);
  if (!body) return { ok: false, error: "note" };
  if (!(await canSee(access.id, companionId))) return { ok: false, error: "forbidden" };
  const { data, error } = await db
    .from("care_notes")
    .insert({ companion_id: companionId, author_id: access.id, body })
    .select("id, body, created_at")
    .single();
  if (error || !data) {
    log("notes");
    return { ok: false, error: "unavailable" };
  }
  return {
    ok: true,
    note: {
      id: String(data.id),
      body: String(data.body),
      createdAt: String(data.created_at),
      mine: true,
    },
  };
}

function asTopics(value: unknown, fallback: CareTopic[]): CareTopic[] {
  if (!Array.isArray(value) || !value.length) return fallback;
  return value.map(String).filter(isTopic);
}

function asFlags(value: unknown, fallback: CareFlag[]): CareFlag[] {
  if (!Array.isArray(value) || !value.length) return fallback;
  return value.map(String).filter(isFlag);
}

function asFacts(value: unknown, fallback: string[]): string[] {
  if (!Array.isArray(value) || !value.length) return fallback;
  return value.map(String).filter((item) => item.length > 0).slice(0, 6);
}

export async function loadCareBoard(
  access: Access & { email: string },
  personId: string,
  days: number,
): Promise<CareBoard> {
  const db = getSupabase();
  if (!db) return emptyBoard({ signedIn: access.signedIn, email: access.email });
  if (!access.signedIn) return emptyBoard({ ready: true });

  const invite = await inviteCode(access);
  const people: CarePerson[] = [
    { id: access.id, name: (await companionName(access.id)) || "", own: true },
  ];
  const { data: links, error: linkError } = await db
    .from("care_links")
    .select("companion_id")
    .eq("caregiver_id", access.id)
    .order("created_at", { ascending: false });
  if (linkError) log("board");
  for (const link of links || []) {
    const id = String(link.companion_id);
    if (people.some((person) => person.id === id)) continue;
    people.push({ id, name: (await companionName(id)) || "", own: false });
  }

  const chosen =
    people.find((person) => person.id === personId) ||
    people.find((person) => !person.own) ||
    people[0] ||
    null;
  if (!chosen) {
    return emptyBoard({
      ready: true,
      signedIn: true,
      email: access.email,
      invite: invite.code,
    });
  }

  const windowDays = days === 1 || days === 30 ? days : 7;
  const since = new Date(Date.now() - windowDays * 24 * 60 * 60 * 1000).toISOString();
  const { data: sessions, error: sessionError } = await db
    .from("voice_sessions")
    .select("id, started_at, ended_at, summary, topics, care_flags, facts")
    .eq("companion_id", chosen.id)
    .gte("started_at", since)
    .order("started_at", { ascending: false })
    .limit(40);
  if (sessionError) log("board");

  const ids = (sessions || []).map((row) => String(row.id));
  const lines = new Map<string, CareLine[]>();
  if (ids.length) {
    const { data: turns, error: turnError } = await db
      .from("turns")
      .select("session_id, role, transcript, created_at")
      .in("session_id", ids)
      .order("created_at", { ascending: true });
    if (turnError) log("board");
    for (const turn of turns || []) {
      const bucket = lines.get(String(turn.session_id)) || [];
      if (bucket.length < 80) {
        bucket.push({
          role: turn.role === "assistant" ? "assistant" : "user",
          text: String(turn.transcript),
        });
      }
      lines.set(String(turn.session_id), bucket);
    }
  }

  const now = Date.now();
  const calls: CareCall[] = [];
  for (const row of sessions || []) {
    const callLines = lines.get(String(row.id)) || [];
    const digest: CallDigest = digestCall(callLines);
    const summary = String(row.summary || "") || digest.summary;
    const topics = asTopics(row.topics, digest.topics);
    const flags = asFlags(row.care_flags, digest.flags);
    const facts = asFacts(row.facts, digest.facts);
    if (!row.summary && callLines.length) {
      void refreshSessionDigest(chosen.id, String(row.id));
    }
    calls.push({
      id: String(row.id),
      startedAt: String(row.started_at),
      seconds: sessionSeconds(String(row.started_at), row.ended_at ? String(row.ended_at) : null, 0, now),
      summary,
      topics,
      flags,
      facts,
      lines: callLines,
    });
  }

  const { data: memories } = await db
    .from("memories")
    .select("body")
    .eq("companion_id", chosen.id)
    .order("created_at", { ascending: false })
    .limit(12);

  const { data: notes } = await db
    .from("care_notes")
    .select("id, body, created_at, author_id")
    .eq("companion_id", chosen.id)
    .order("created_at", { ascending: false })
    .limit(30);

  const topicCount = new Map<CareTopic, number>();
  const flagCount = new Map<CareFlag, number>();
  for (const call of calls) {
    for (const topic of call.topics) topicCount.set(topic, (topicCount.get(topic) || 0) + 1);
    for (const flag of call.flags) flagCount.set(flag, (flagCount.get(flag) || 0) + 1);
  }

  return {
    ready: true,
    signedIn: true,
    email: access.email,
    people,
    person: chosen,
    invite: invite.code,
    calls,
    memories: (memories || []).map((row) => String(row.body)),
    notes: (notes || []).map((row) => ({
      id: String(row.id),
      body: String(row.body),
      createdAt: String(row.created_at),
      mine: String(row.author_id) === access.id,
    })),
    topics: [...topicCount.entries()]
      .map(([id, count]) => ({ id, count }))
      .sort((a, b) => b.count - a.count),
    flags: [...flagCount.entries()]
      .map(([id, count]) => ({ id, count }))
      .sort((a, b) => b.count - a.count),
  };
}
