-- Zallud: un solo correo de confirmación por cancelación de suscripción.
-- Solo el servidor (service_role) accede.
create table if not exists public.cancellation_emails (
  event_key text primary key,
  companion_id uuid not null references public.companions (id) on delete cascade,
  provider text not null check (provider in ('stripe', 'mercadopago')),
  subscription_id text not null,
  status text not null check (status in ('sending', 'sent', 'failed')),
  resend_id text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create index if not exists cancellation_emails_companion_idx on public.cancellation_emails (companion_id);
alter table public.cancellation_emails enable row level security;
revoke all on public.cancellation_emails from anon, authenticated;
grant all on public.cancellation_emails to service_role;
