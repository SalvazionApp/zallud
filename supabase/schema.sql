-- Zallud. Run this in the Zallud Supabase project, not in another product.
-- The browser never uses the anon key. The Next.js server uses the service role.
-- Row Level Security is on and there are no policies, so the anon key cannot read or write.

create extension if not exists pgcrypto;

create table if not exists public.companions (
  id uuid primary key,
  display_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint companions_name_len check (char_length(display_name) <= 40)
);

create table if not exists public.voice_sessions (
  id uuid primary key default gen_random_uuid(),
  companion_id uuid not null references public.companions (id) on delete cascade,
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

create table if not exists public.turns (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.voice_sessions (id) on delete cascade,
  companion_id uuid not null references public.companions (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  transcript text not null check (char_length(transcript) between 1 and 4000),
  created_at timestamptz not null default now()
);

create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  companion_id uuid not null references public.companions (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 280),
  created_at timestamptz not null default now()
);

create index if not exists memories_companion_idx
  on public.memories (companion_id, created_at);

create index if not exists turns_session_idx
  on public.turns (session_id, created_at);

alter table public.companions enable row level security;
alter table public.voice_sessions enable row level security;
alter table public.turns enable row level security;
alter table public.memories enable row level security;

revoke all on public.companions from anon, authenticated;
revoke all on public.voice_sessions from anon, authenticated;
revoke all on public.turns from anon, authenticated;
revoke all on public.memories from anon, authenticated;

grant all on public.companions to service_role;
grant all on public.voice_sessions to service_role;
grant all on public.turns to service_role;
grant all on public.memories to service_role;
