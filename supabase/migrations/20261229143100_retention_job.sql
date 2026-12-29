-- Zallud: borrado automático según el punto 8 de la Política de Privacidad (vigente 29-dic-2026).
-- Aprobada por Cristian el 29-dic-2026 (t1145u).
--   * Restos de uso sin cuenta: 30 días.
--   * Conversaciones, extractos y clasificación (voice_sessions y turns): 12 meses desde cada conversación.
--   * Cuenta, recuerdos y datos asociados (memories, care_*, consents, subscriptions): tras 24 meses sin uso.
-- Las cuentas con un plan pagado vigente o una suscripción que aún cobra no se borran.
-- Para contar sin borrar: select private.zallud_apply_retention(true);

create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated, service_role;

-- Registro solo con conteos, sin datos personales.
create table if not exists private.retention_runs (
  id bigint generated always as identity primary key,
  ran_at timestamptz not null default now(),
  result jsonb not null
);
alter table private.retention_runs enable row level security;
revoke all on private.retention_runs from public, anon, authenticated, service_role;

create or replace function private.zallud_apply_retention(dry_run boolean default false)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  anon_cutoff timestamptz := now() - interval '30 days';
  conv_cutoff timestamptz := now() - interval '12 months';
  idle_cutoff timestamptz := now() - interval '24 months';
  anon_ids uuid[];
  idle_ids uuid[];
  idle_users uuid[];
  n_sessions bigint;
  n_turns bigint;
  result jsonb;
begin
  -- 1. Restos de uso sin cuenta.
  select coalesce(array_agg(c.id), '{}') into anon_ids
  from public.companions c
  where c.user_id is null
    and c.created_at < anon_cutoff
    and not exists (select 1 from auth.users u where u.id = c.id);

  -- 2. Cuentas sin uso por 24 meses. companions.updated_at se renueva en cada petición con sesión.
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

  -- Incluye filas de cuenta cuyo usuario de Auth ya no existe.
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

  result := jsonb_build_object(
    'dry_run', dry_run,
    'voice_sessions', n_sessions,
    'turns', n_turns,
    'anonymous_companions', cardinality(anon_ids),
    'inactive_companions', cardinality(idle_ids),
    'inactive_auth_users', cardinality(idle_users)
  );

  if dry_run then
    return result;
  end if;

  -- Las claves foráneas en cascada borran los datos asociados.
  delete from public.voice_sessions where started_at < conv_cutoff;
  delete from public.turns where created_at < conv_cutoff;
  delete from public.companions where id = any (anon_ids) and user_id is null;
  delete from public.companions where id = any (idle_ids);
  delete from auth.users where id = any (idle_users);

  insert into private.retention_runs (result) values (result);
  delete from private.retention_runs where ran_at < now() - interval '12 months';
  return result;
end;
$$;

revoke all on function private.zallud_apply_retention(boolean) from public, anon, authenticated, service_role;

-- Todos los días a las 07:15 UTC (04:15 en Chile en horario de verano).
select cron.schedule('zallud-retention-daily', '15 7 * * *', 'select private.zallud_apply_retention(false)');

-- Para detener la tarea: select cron.unschedule('zallud-retention-daily');
