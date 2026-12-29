-- Zallud: tres planes mensuales (Compañero, Amigo, Hermano) y muestra gratis de 3 días.
-- Aprobada por Cristian el 29-dic-2026 (t1145u). Aplicar en el proyecto Supabase de Zallud (ncejjqsoglymkzzuisom)
-- antes de desplegar el código.
-- No hay plan Gratis: el plan de entrada es la muestra gratis de 3 días desde la creación de la cuenta.

begin;

-- 1. Inicio de la muestra gratis (se fija una sola vez, al crear la cuenta).
alter table public.companions add column if not exists trial_started_at timestamptz;

-- 2. Aviso de suscripción de la primera conversación (a los ~15 minutos), mostrado una sola vez.
alter table public.companions add column if not exists subscribe_prompt_shown_at timestamptz;

-- 3. companions.plan acepta trial, companero, amigo y hermano.
--    Se mantienen 'free' y 'premium' para no romper filas antiguas; el código trata 'free' como trial
--    y 'premium' vigente como plan pagado con la cuota de Compañero.
alter table public.companions drop constraint if exists companions_plan;
alter table public.companions add constraint companions_plan
  check (plan in ('trial', 'companero', 'amigo', 'hermano', 'free', 'premium'));

alter table public.companions alter column plan set default 'trial';

-- Cuentas existentes sin plan pagado pasan a 'trial'. Su muestra se cuenta desde created_at
-- si trial_started_at está vacío (así lo calcula el código).
update public.companions
  set plan = 'trial'
  where plan = 'free'
    and (premium_until is null or premium_until <= now());

-- 4. La tabla subscriptions guarda plan, período y cancelación.
alter table public.subscriptions add column if not exists plan text;
alter table public.subscriptions add column if not exists current_period_end timestamptz;
alter table public.subscriptions add column if not exists cancel_at_period_end boolean not null default false;
-- Mercado Pago: hasta cuándo se mantiene el plan después de que el usuario cancela.
alter table public.subscriptions add column if not exists paid_through timestamptz;

alter table public.subscriptions drop constraint if exists subscriptions_plan;
alter table public.subscriptions add constraint subscriptions_plan
  check (plan is null or plan in ('companero', 'amigo', 'hermano'));

create index if not exists subscriptions_companion_idx
  on public.subscriptions (companion_id, updated_at desc);

commit;

-- Reversa (solo si hiciera falta):
-- begin;
-- alter table public.companions drop constraint if exists companions_plan;
-- update public.companions set plan = 'free' where plan = 'trial';
-- update public.companions set plan = 'premium' where plan in ('companero', 'amigo', 'hermano');
-- alter table public.companions add constraint companions_plan check (plan in ('free', 'premium'));
-- alter table public.companions alter column plan set default 'free';
-- commit;
