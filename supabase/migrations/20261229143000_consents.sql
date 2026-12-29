-- Zallud: prueba del consentimiento y permiso opcional para mejorar Zallud.
-- Aprobada por Cristian el 29-dic-2026 (t1145u). Solo el servidor (service_role) accede.
create table if not exists public.consents (
  id uuid primary key default gen_random_uuid(),
  companion_id uuid not null references public.companions (id) on delete cascade,
  version text not null check (char_length(version) between 1 and 40),
  locale text not null check (locale in ('en', 'es', 'fr', 'it', 'pt')),
  terms boolean not null,
  adult boolean not null,
  sensitive_data boolean not null,
  improve_zallud boolean not null default false,
  accepted_at timestamptz not null default now(),
  revoked_at timestamptz,
  improve_revoked_at timestamptz
);
create index if not exists consents_companion_idx on public.consents (companion_id, accepted_at desc);
alter table public.consents enable row level security;
revoke all on public.consents from anon, authenticated;
grant all on public.consents to service_role;
