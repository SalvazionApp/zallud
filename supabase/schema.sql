-- Zallud. Run this in the Zallud Supabase project, not in another product.
-- The anon key is only for Supabase Auth. These tables stay closed to the browser.
-- The Next.js server uses the service role. Row Level Security is on and there are no policies.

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

alter table public.companions add column if not exists email text not null default '';
alter table public.companions add column if not exists user_id uuid;
alter table public.companions add column if not exists plan text not null default 'free';
alter table public.companions add column if not exists premium_until timestamptz;

alter table public.companions drop constraint if exists companions_email_len;
alter table public.companions add constraint companions_email_len check (char_length(email) <= 320);
alter table public.companions drop constraint if exists companions_plan;
alter table public.companions add constraint companions_plan check (plan in ('free', 'premium'));

create unique index if not exists companions_user_idx on public.companions (user_id);

create index if not exists sessions_companion_idx
  on public.voice_sessions (companion_id, started_at desc);

create table if not exists public.subscriptions (
  id text primary key,
  companion_id uuid not null references public.companions (id) on delete cascade,
  provider text not null check (provider in ('stripe', 'mercadopago')),
  status text not null,
  updated_at timestamptz not null default now()
);

alter table public.subscriptions enable row level security;
revoke all on public.subscriptions from anon, authenticated;
grant all on public.subscriptions to service_role;

grant all on public.companions to service_role;
grant all on public.voice_sessions to service_role;
grant all on public.turns to service_role;
grant all on public.memories to service_role;

alter table public.voice_sessions add column if not exists summary text not null default '';
alter table public.voice_sessions add column if not exists topics text[] not null default '{}';
alter table public.voice_sessions add column if not exists care_flags text[] not null default '{}';
alter table public.voice_sessions add column if not exists facts text[] not null default '{}';

alter table public.voice_sessions drop constraint if exists sessions_summary_len;
alter table public.voice_sessions add constraint sessions_summary_len check (char_length(summary) <= 400);

create table if not exists public.care_invites (
  companion_id uuid primary key references public.companions (id) on delete cascade,
  code text not null unique,
  created_at timestamptz not null default now(),
  constraint care_invites_code check (char_length(code) between 6 and 8)
);

create table if not exists public.care_links (
  id uuid primary key default gen_random_uuid(),
  caregiver_id uuid not null references public.companions (id) on delete cascade,
  companion_id uuid not null references public.companions (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (caregiver_id, companion_id),
  constraint care_links_not_self check (caregiver_id <> companion_id)
);

create table if not exists public.care_notes (
  id uuid primary key default gen_random_uuid(),
  companion_id uuid not null references public.companions (id) on delete cascade,
  author_id uuid not null references public.companions (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

create index if not exists care_links_caregiver_idx
  on public.care_links (caregiver_id, created_at desc);

create index if not exists care_notes_companion_idx
  on public.care_notes (companion_id, created_at desc);

alter table public.care_invites enable row level security;
alter table public.care_links enable row level security;
alter table public.care_notes enable row level security;

revoke all on public.care_invites from anon, authenticated;
revoke all on public.care_links from anon, authenticated;
revoke all on public.care_notes from anon, authenticated;

grant all on public.care_invites to service_role;
grant all on public.care_links to service_role;
grant all on public.care_notes to service_role;
