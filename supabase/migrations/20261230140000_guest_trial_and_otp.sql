-- Zallud: prueba sin cuenta (5 min, una vez por dispositivo, tope diario atómico),
-- acceso por código de un solo uso al correo y borrado de datos de invitados a los 7 días.
-- Solo el servidor (service_role) accede.

create table if not exists public.guest_trials (
  device_id uuid primary key,
  ip_hash text not null,
  day date not null default (now() at time zone 'UTC')::date,
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  mint_count integer not null default 1,
  handoff_user_id uuid,
  handoff_at timestamptz
);

create index if not exists guest_trials_day_idx on public.guest_trials (day);
create index if not exists guest_trials_ip_day_idx on public.guest_trials (ip_hash, day);

alter table public.guest_trials enable row level security;
revoke all on public.guest_trials from anon, authenticated;
grant all on public.guest_trials to service_role;

create table if not exists public.guest_daily_caps (
  day date primary key,
  used integer not null default 0
);

alter table public.guest_daily_caps enable row level security;
revoke all on public.guest_daily_caps from anon, authenticated;
grant all on public.guest_daily_caps to service_role;

create table if not exists public.email_login_codes (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  code_hash text not null,
  ip_hash text not null,
  attempts integer not null default 0,
  max_attempts integer not null default 5,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists email_login_codes_email_idx on public.email_login_codes (email, created_at desc);
create index if not exists email_login_codes_ip_idx on public.email_login_codes (ip_hash, created_at desc);
create index if not exists email_login_codes_expires_idx on public.email_login_codes (expires_at);

alter table public.email_login_codes enable row level security;
revoke all on public.email_login_codes from anon, authenticated;
grant all on public.email_login_codes to service_role;

-- Reclamo atómico de una prueba sin cuenta:
-- 1) Máximo una prueba por dispositivo (con hasta 1 reconexión dentro del mismo bloque de 5 min si quedan >= 30 s).
-- 2) Tope diario global atómico (por defecto 100/día UTC) y tope diario por IP con hash (por defecto 3/día UTC).
create or replace function public.claim_guest_trial(
  p_device_id uuid,
  p_ip_hash text,
  p_daily_cap integer default 100,
  p_ip_cap integer default 3,
  p_duration_seconds integer default 300
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := now();
  v_day date := (v_now at time zone 'UTC')::date;
  v_existing public.guest_trials%rowtype;
  v_remaining integer;
  v_ip_count integer;
  v_used integer;
  v_expires timestamptz;
begin
  if p_device_id is null or p_ip_hash is null or char_length(p_ip_hash) < 16 then
    return jsonb_build_object('status', 'invalid');
  end if;
  if p_daily_cap <= 0 or p_ip_cap <= 0 or p_duration_seconds < 30 or p_duration_seconds > 300 then
    return jsonb_build_object('status', 'invalid');
  end if;

  -- Serializa intentos concurrentes del mismo dispositivo.
  perform pg_advisory_xact_lock(hashtextextended(p_device_id::text, 1041));

  select * into v_existing
  from public.guest_trials
  where device_id = p_device_id
  for update;

  if found then
    v_remaining := floor(extract(epoch from (v_existing.expires_at - v_now)))::integer;
    if v_existing.handoff_user_id is null and v_existing.mint_count < 2 and v_remaining >= 30 then
      update public.guest_trials
      set mint_count = mint_count + 1
      where device_id = p_device_id;
      return jsonb_build_object(
        'status', 'ok',
        'remaining_seconds', least(v_remaining, p_duration_seconds),
        'expires_at', floor(extract(epoch from v_existing.expires_at))::bigint,
        'reused', true
      );
    end if;
    return jsonb_build_object('status', 'used');
  end if;

  -- Serializa tope diario por IP con hash.
  perform pg_advisory_xact_lock(hashtextextended(p_ip_hash || ':' || v_day::text, 1042));

  select count(*) into v_ip_count
  from public.guest_trials
  where ip_hash = p_ip_hash and day = v_day;

  if v_ip_count >= p_ip_cap then
    return jsonb_build_object('status', 'cap', 'reason', 'ip');
  end if;

  -- Tope global diario atómico.
  insert into public.guest_daily_caps (day, used)
  values (v_day, 0)
  on conflict (day) do nothing;

  update public.guest_daily_caps
  set used = used + 1
  where day = v_day and used < p_daily_cap
  returning used into v_used;

  if not found then
    return jsonb_build_object('status', 'cap', 'reason', 'global');
  end if;

  v_expires := v_now + make_interval(secs => p_duration_seconds);

  insert into public.guest_trials (device_id, ip_hash, day, started_at, expires_at, mint_count)
  values (p_device_id, p_ip_hash, v_day, v_now, v_expires, 1);

  return jsonb_build_object(
    'status', 'ok',
    'remaining_seconds', p_duration_seconds,
    'expires_at', floor(extract(epoch from v_expires))::bigint,
    'daily_used', v_used,
    'reused', false
  );
end;
$$;

revoke all on function public.claim_guest_trial(uuid, text, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.claim_guest_trial(uuid, text, integer, integer, integer) to service_role;

-- Actualiza el trabajo diario de retención para borrar datos de invitados sin cuenta a los 7 días
-- (antes 30 días) y limpiar códigos de acceso expirados.
create or replace function private.zallud_apply_retention(dry_run boolean default false)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  anon_cutoff timestamptz := now() - interval '7 days';
  conv_cutoff timestamptz := now() - interval '12 months';
  idle_cutoff timestamptz := now() - interval '24 months';
  code_cutoff timestamptz := now() - interval '1 day';
  anon_ids uuid[];
  idle_ids uuid[];
  idle_users uuid[];
  n_sessions bigint;
  n_turns bigint;
  n_codes bigint;
  result jsonb;
begin
  -- 1. Datos de prueba sin cuenta: se borran a los 7 días si no se traspasaron a una cuenta.
  select coalesce(array_agg(c.id), '{}') into anon_ids
  from public.companions c
  where c.user_id is null
    and c.created_at < anon_cutoff
    and not exists (select 1 from auth.users u where u.id = c.id);

  -- 2. Cuentas sin uso por 24 meses.
  select coalesce(array_agg(u.id), '{}') into idle_users
  from auth.users u
  left join public.companions c on c.user_id = u.id
  where greatest(
      u.created_at, u.last_sign_in_at, c.created_at, c.updated_at, c.premium_until,
      (select max(s.started_at) from public.voice_sessions s where s.companion_id = c.id),
      (select max(m.created_at) from public.memories m where m.companion_id = c.id),
      (select max(n.created_at) from public.care_notes n where n.companion_id = c.id or n.author_id = c.id),
      (select max(l.created_at) from public.care_links l where l.companion_id = c.id or l.caregiver_id = c.id),
      (select max(k.accepted_at) from public.consents k where k.companion_id = c.id),
      (select max(greatest(b.updated_at, b.current_period_end, b.paid_through)) from public.subscriptions b where b.companion_id = c.id)
    ) < idle_cutoff
    and not exists (
      select 1 from public.subscriptions b
      where b.companion_id = c.id
        and b.status in ('active', 'trialing', 'authorized', 'past_due', 'paused')
        and not b.cancel_at_period_end
    );

  select coalesce(array_agg(c.id), '{}') into idle_ids
  from public.companions c
  where c.user_id = any (idle_users)
     or (c.user_id is not null
         and not exists (select 1 from auth.users u where u.id = c.user_id)
         and greatest(c.created_at, c.updated_at, c.premium_until,
               (select max(s.started_at) from public.voice_sessions s where s.companion_id = c.id)) < idle_cutoff
         and not exists (
           select 1 from public.subscriptions b
           where b.companion_id = c.id
             and b.status in ('active', 'trialing', 'authorized', 'past_due', 'paused')
             and not b.cancel_at_period_end));

  -- 3. Conversaciones de más de 12 meses.
  select count(*) into n_sessions from public.voice_sessions s where s.started_at < conv_cutoff;
  select count(*) into n_turns from public.turns t
  where t.created_at < conv_cutoff
     or exists (select 1 from public.voice_sessions s where s.id = t.session_id and s.started_at < conv_cutoff);

  -- 4. Códigos de acceso expirados.
  select count(*) into n_codes from public.email_login_codes where expires_at < code_cutoff;

  result := jsonb_build_object(
    'dry_run', dry_run,
    'voice_sessions', n_sessions,
    'turns', n_turns,
    'anonymous_companions', cardinality(anon_ids),
    'inactive_companions', cardinality(idle_ids),
    'inactive_auth_users', cardinality(idle_users),
    'expired_login_codes', n_codes
  );

  if dry_run then
    return result;
  end if;

  delete from public.voice_sessions where started_at < conv_cutoff;
  delete from public.turns where created_at < conv_cutoff;
  delete from public.companions where id = any (anon_ids) and user_id is null;
  delete from public.companions where id = any (idle_ids);
  delete from auth.users where id = any (idle_users);
  delete from public.email_login_codes where expires_at < code_cutoff;

  insert into private.retention_runs (result) values (result);
  delete from private.retention_runs where ran_at < now() - interval '12 months';
  return result;
end;
$$;

revoke all on function private.zallud_apply_retention(boolean) from public, anon, authenticated, service_role;
