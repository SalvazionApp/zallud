import { getSupabase } from "./supabase";

export type MemoryRow = { id: string; body: string };

function log(route: string) {
  console.error(JSON.stringify({ service: "zallud", route, code: "store" }));
}

export async function loadCompanion(id: string): Promise<{
  persisted: boolean;
  name: string;
  memories: MemoryRow[];
}> {
  const db = getSupabase();
  if (!db) return { persisted: false, name: "", memories: [] };

  const { data: companion, error } = await db
    .from("companions")
    .select("display_name")
    .eq("id", id)
    .maybeSingle();
  if (error) {
    log("companion");
    return { persisted: false, name: "", memories: [] };
  }

  const { data: memories, error: memoryError } = await db
    .from("memories")
    .select("id, body")
    .eq("companion_id", id)
    .order("created_at", { ascending: true })
    .limit(12);
  if (memoryError) {
    log("memories");
    return {
      persisted: true,
      name: companion?.display_name || "",
      memories: [],
    };
  }

  return {
    persisted: true,
    name: companion?.display_name || "",
    memories: (memories || []).map((row) => ({
      id: String(row.id),
      body: String(row.body),
    })),
  };
}

export async function saveName(id: string, name: string) {
  const db = getSupabase();
  if (!db) return { persisted: false as const };
  const { error } = await db.from("companions").upsert({
    id,
    display_name: name,
    updated_at: new Date().toISOString(),
  });
  if (error) {
    log("companion");
    return { persisted: false as const };
  }
  return { persisted: true as const };
}

async function ensureCompanion(id: string) {
  const db = getSupabase();
  if (!db) return false;
  const { error } = await db
    .from("companions")
    .upsert({ id }, { onConflict: "id", ignoreDuplicates: true });
  if (error) {
    log("companion");
    return false;
  }
  return true;
}

export async function addMemory(id: string, body: string) {
  const db = getSupabase();
  if (!db) {
    return {
      persisted: false as const,
      memory: { id: crypto.randomUUID(), body },
    };
  }
  if (!(await ensureCompanion(id))) {
    return { persisted: false as const, memory: { id: crypto.randomUUID(), body } };
  }
  const { data, error } = await db
    .from("memories")
    .insert({ companion_id: id, body })
    .select("id, body")
    .single();
  if (error || !data) {
    log("memories");
    return { persisted: false as const, memory: { id: crypto.randomUUID(), body } };
  }
  return {
    persisted: true as const,
    memory: { id: String(data.id), body: String(data.body) },
  };
}

export async function removeMemory(companionId: string, memoryId: string) {
  const db = getSupabase();
  if (!db) return { persisted: false as const, ok: true as const };
  const { error } = await db
    .from("memories")
    .delete()
    .eq("id", memoryId)
    .eq("companion_id", companionId);
  if (error) {
    log("memories");
    return { persisted: true as const, ok: false as const };
  }
  return { persisted: true as const, ok: true as const };
}

export async function startVoiceSession(companionId: string, name: string) {
  const db = getSupabase();
  if (!db) return { persisted: false as const, id: null };
  if (name) {
    const saved = await saveName(companionId, name);
    if (!saved.persisted) return { persisted: false as const, id: null };
  } else if (!(await ensureCompanion(companionId))) {
    return { persisted: false as const, id: null };
  }
  const { data, error } = await db
    .from("voice_sessions")
    .insert({ companion_id: companionId })
    .select("id")
    .single();
  if (error || !data) {
    log("sessions");
    return { persisted: false as const, id: null };
  }
  return { persisted: true as const, id: String(data.id) };
}

export async function endVoiceSession(companionId: string, sessionId: string) {
  const db = getSupabase();
  if (!db) return { ok: true as const };
  const { error } = await db
    .from("voice_sessions")
    .update({ ended_at: new Date().toISOString() })
    .eq("id", sessionId)
    .eq("companion_id", companionId);
  if (error) log("sessions");
  return { ok: !error };
}

export async function addTurn(
  companionId: string,
  sessionId: string,
  role: "user" | "assistant",
  transcript: string,
) {
  const db = getSupabase();
  if (!db) return { persisted: false as const };
  const { data: session, error: sessionError } = await db
    .from("voice_sessions")
    .select("id")
    .eq("id", sessionId)
    .eq("companion_id", companionId)
    .maybeSingle();
  if (sessionError || !session) {
    log("turns");
    return { persisted: false as const };
  }
  const { error } = await db.from("turns").insert({
    session_id: sessionId,
    companion_id: companionId,
    role,
    transcript,
  });
  if (error) log("turns");
  return { persisted: !error };
}
