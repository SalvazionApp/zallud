-- Zallud: endurecimiento de la prueba sin cuenta y del acceso por código.
-- Aditiva: nueva columna con default y funciones nuevas; solo service_role ejecuta.

-- released = true: el reclamo se liberó porque no se pudo emitir el token de voz. La fila se conserva
-- para que el traspaso de datos de la prueba siga siendo posible, pero no cuenta como prueba usada.
alter table public.guest_trials add column if not exists released boolean not null default false;


-- Libera un reclamo cuando no se pudo emitir el token de voz (fallo upstream).
-- Primer reclamo: borra la fila (libera el dispositivo y el tope por IP) y descuenta el tope diario.
-- Reconexión: devuelve mint_count a 1 para que la reconexión siga disponible.
create or replace function public.release_guest_trial(p_device_id uuid, p_reused boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.guest_trials%rowtype;
begin
  if p_device_id is null then
    return jsonb_build_object('status', 'invalid');
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_device_id::text, 1041));
  select * into v_row from public.guest_trials where device_id = p_device_id for update;
  if not found then
    return jsonb_build_object('status', 'none');
  end if;
  if p_reused then
    if v_row.mint_count > 1 then
      update public.guest_trials set mint_count = mint_count - 1 where device_id = p_device_id;
    end if;
    return jsonb_build_object('status', 'released_reconnect');
  end if;
  if v_row.mint_count <> 1 or v_row.handoff_user_id is not null then
    return jsonb_build_object('status', 'kept');
  end if;
  update public.guest_trials set released = true where device_id = p_device_id;
  update public.guest_daily_caps set used = greatest(0, used - 1) where day = v_row.day;
  return jsonb_build_object('status', 'released');
end;
$$;

revoke all on function public.release_guest_trial(uuid, boolean) from public, anon, authenticated;
grant execute on function public.release_guest_trial(uuid, boolean) to service_role;

-- claim_guest_trial no cambia; se redefine solo para dejar el texto vigente junto a release_guest_trial.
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

  perform pg_advisory_xact_lock(hashtextextended(p_device_id::text, 1041));

  select * into v_existing
  from public.guest_trials
  where device_id = p_device_id
  for update;

  if found and not v_existing.released then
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

  perform pg_advisory_xact_lock(hashtextextended(p_ip_hash || ':' || v_day::text, 1042));

  select count(*) into v_ip_count
  from public.guest_trials
  where ip_hash = p_ip_hash and day = v_day and not released;

  if v_ip_count >= p_ip_cap then
    return jsonb_build_object('status', 'cap', 'reason', 'ip');
  end if;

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

  insert into public.guest_trials (device_id, ip_hash, day, started_at, expires_at, mint_count, released)
  values (p_device_id, p_ip_hash, v_day, v_now, v_expires, 1, false)
  on conflict (device_id) do update
    set ip_hash = excluded.ip_hash,
        day = excluded.day,
        started_at = excluded.started_at,
        expires_at = excluded.expires_at,
        mint_count = 1,
        released = false;

  return jsonb_build_object(
    'status', 'ok',
    'remaining_seconds', p_duration_seconds,
    'expires_at', floor(extract(epoch from v_expires))::bigint,
    'reused', false
  );
end;
$$;

revoke all on function public.claim_guest_trial(uuid, text, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.claim_guest_trial(uuid, text, integer, integer, integer) to service_role;

-- Emisión atómica de códigos: serializa por correo y por IP, aplica límites y anula códigos anteriores.
create or replace function public.issue_email_login_code(
  p_email text,
  p_ip_hash text,
  p_code_hash text,
  p_expires_at timestamptz,
  p_max_attempts integer default 5,
  p_email_limit integer default 3,
  p_ip_limit integer default 8
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_since timestamptz := now() - interval '10 minutes';
  v_email_count integer;
  v_ip_count integer;
  v_id uuid;
begin
  if p_email is null or p_ip_hash is null or p_code_hash is null or p_expires_at is null then
    return jsonb_build_object('status', 'invalid');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('otp-email:' || p_email, 2041));
  perform pg_advisory_xact_lock(hashtextextended('otp-ip:' || p_ip_hash, 2042));

  select count(*) into v_email_count from public.email_login_codes where email = p_email and created_at >= v_since;
  select count(*) into v_ip_count from public.email_login_codes where ip_hash = p_ip_hash and created_at >= v_since;
  if v_email_count >= p_email_limit or v_ip_count >= p_ip_limit then
    return jsonb_build_object('status', 'rate');
  end if;

  update public.email_login_codes set used_at = now() where email = p_email and used_at is null;

  insert into public.email_login_codes (email, code_hash, ip_hash, expires_at, max_attempts)
  values (p_email, p_code_hash, p_ip_hash, p_expires_at, p_max_attempts)
  returning id into v_id;

  return jsonb_build_object('status', 'ok', 'id', v_id);
end;
$$;

revoke all on function public.issue_email_login_code(text, text, text, timestamptz, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.issue_email_login_code(text, text, text, timestamptz, integer, integer, integer) to service_role;

-- Consumo atómico: solo vale el código más reciente del correo; cada intento cuenta aunque sea concurrente.
create or replace function public.consume_email_login_code(p_email text, p_code_hash text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.email_login_codes%rowtype;
begin
  if p_email is null or p_code_hash is null then
    return jsonb_build_object('status', 'invalid');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('otp-email:' || p_email, 2041));

  select * into v_row
  from public.email_login_codes
  where email = p_email
  order by created_at desc
  limit 1
  for update;

  if not found or v_row.used_at is not null or v_row.expires_at <= now() or v_row.attempts >= v_row.max_attempts then
    return jsonb_build_object('status', 'invalid');
  end if;

  update public.email_login_codes set attempts = attempts + 1 where id = v_row.id;

  if v_row.code_hash <> p_code_hash then
    return jsonb_build_object('status', 'invalid');
  end if;

  update public.email_login_codes set used_at = now() where email = p_email and used_at is null;
  return jsonb_build_object('status', 'ok');
end;
$$;

revoke all on function public.consume_email_login_code(text, text) from public, anon, authenticated;
grant execute on function public.consume_email_login_code(text, text) to service_role;
