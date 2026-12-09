-- ============================================================
-- NETA · Esquema Supabase (ejecutar completo en SQL Editor)
-- ============================================================
create extension if not exists pgcrypto;

-- 1. TABLAS ---------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  business_name text,
  whatsapp_phone text,
  currency_symbol text not null default 'RD$',
  plan_type text not null default 'Gratis' check (plan_type in ('Gratis','Fundador','Pro')),
  plan_expires_at timestamptz,
  monthly_quotes_count int not null default 0,
  materials_pct int not null default 30 check (materials_pct between 0 and 100),
  fixed_expenses_pct int not null default 20 check (fixed_expenses_pct between 0 and 100),
  logo_url text,
  brand_color text not null default '#0F172A',
  is_admin boolean not null default false
);

create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_name text not null,
  client_phone text,
  service_description text,
  internal_materials_cost numeric(14,2) not null default 0,
  internal_labor_profit numeric(14,2) not null default 0,
  total_price numeric(14,2) not null default 0,
  status text not null default 'Enviada' check (status in ('Enviada','Aprobada','Cobrada','Rechazada')),
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  quote_id uuid references public.quotes(id) on delete set null,
  type text not null check (type in ('Ingreso','Gasto')),
  category text not null check (category in ('Ganancia Neta','Materiales','Gasto Fijo','Transporte','Retiro Personal')),
  amount numeric(14,2) not null check (amount >= 0),
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.app_config (
  id int primary key default 1 check (id = 1),
  founder_spots_remaining int not null default 100,
  bank_info_transfer text,
  admin_whatsapp_phone text,
  paypal_subscription_url text
);
insert into public.app_config (id) values (1) on conflict (id) do nothing;

create table if not exists public.subscription_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  user_email text,
  amount numeric(14,2),
  method text,
  status text not null default 'Pendiente' check (status in ('Pendiente','Aprobado','Rechazado')),
  created_at timestamptz not null default now()
);

create index if not exists quotes_user_idx on public.quotes (user_id, created_at desc);
create index if not exists tx_user_idx on public.transactions (user_id, created_at desc);
create index if not exists pay_status_idx on public.subscription_payments (status, created_at desc);

-- 2. FUNCIONES AUXILIARES -------------------------------------
create or replace function public.is_admin()
returns boolean language sql security definer stable set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false)
$$;

-- Perfil automático al registrarse
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email) on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Perfiles de usuarios que ya existían
insert into public.profiles (id, email) select id, email from auth.users on conflict (id) do nothing;

-- Un usuario normal no puede cambiar su plan, su rol ni su contador
create or replace function public.guard_profile()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated','anon') and not public.is_admin() then
    new.is_admin := old.is_admin;
    new.plan_type := old.plan_type;
    new.plan_expires_at := old.plan_expires_at;
    new.monthly_quotes_count := old.monthly_quotes_count;
    new.email := old.email;
  end if;
  return new;
end $$;

drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile();

-- Límite del plan Gratis (3 por mes) validado en servidor
create or replace function public.enforce_quote_limit()
returns trigger language plpgsql security definer set search_path = public as $$
declare p public.profiles; c int;
begin
  select * into p from public.profiles where id = new.user_id;
  select count(*) into c from public.quotes
    where user_id = new.user_id and created_at >= date_trunc('month', now());
  if (p.plan_type = 'Gratis' or (p.plan_expires_at is not null and p.plan_expires_at < now()))
     and not p.is_admin and c >= 3 then
    raise exception 'LIMITE_GRATIS';
  end if;
  return new;
end $$;

drop trigger if exists quotes_limit on public.quotes;
create trigger quotes_limit before insert on public.quotes
  for each row execute function public.enforce_quote_limit();

-- monthly_quotes_count +1 (se recalcula por mes, así se reinicia solo)
create or replace function public.bump_quote_count()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.profiles set monthly_quotes_count = (
    select count(*) from public.quotes
    where user_id = new.user_id and created_at >= date_trunc('month', now())
  ) where id = new.user_id;
  return new;
end $$;

drop trigger if exists quotes_count on public.quotes;
create trigger quotes_count after insert on public.quotes
  for each row execute function public.bump_quote_count();

-- Cobrar: cambia estado y crea los 3 movimientos de forma atómica
create or replace function public.cobrar_quote(p_quote_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare q public.quotes; pct int; fijo numeric; neta numeric;
begin
  select * into q from public.quotes where id = p_quote_id and user_id = auth.uid() for update;
  if not found then raise exception 'Cotización no encontrada'; end if;
  if q.status = 'Cobrada' then raise exception 'Esta cotización ya fue cobrada'; end if;
  select fixed_expenses_pct into pct from public.profiles where id = auth.uid();
  fijo := round(q.internal_labor_profit * coalesce(pct,20) / 100.0, 2);
  neta := q.internal_labor_profit - fijo;
  update public.quotes set status = 'Cobrada' where id = q.id;
  insert into public.transactions (user_id, quote_id, type, category, amount, description) values
    (q.user_id, q.id, 'Ingreso', 'Materiales',     q.internal_materials_cost, 'Materiales · ' || q.client_name),
    (q.user_id, q.id, 'Ingreso', 'Gasto Fijo',     fijo,                      'Gasto fijo · ' || q.client_name),
    (q.user_id, q.id, 'Ingreso', 'Ganancia Neta',  neta,                      'Ganancia · '   || q.client_name);
end $$;

-- Activar Plan Fundador (solo admin)
create or replace function public.activate_founder(p_payment_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare pay public.subscription_payments;
begin
  if not public.is_admin() then raise exception 'No autorizado'; end if;
  select * into pay from public.subscription_payments where id = p_payment_id and status = 'Pendiente' for update;
  if not found then raise exception 'Pago no encontrado o ya procesado'; end if;
  update public.profiles set plan_type = 'Fundador',
    plan_expires_at = greatest(coalesce(plan_expires_at, now()), now()) + interval '30 days'
    where id = pay.user_id;
  update public.app_config set founder_spots_remaining = greatest(founder_spots_remaining - 1, 0) where id = 1;
  update public.subscription_payments set status = 'Aprobado' where id = pay.id;
end $$;

revoke all on function public.cobrar_quote(uuid), public.activate_founder(uuid) from public, anon;
grant execute on function public.cobrar_quote(uuid), public.activate_founder(uuid) to authenticated;

-- 3. ROW LEVEL SECURITY ---------------------------------------
alter table public.profiles enable row level security;
alter table public.quotes enable row level security;
alter table public.transactions enable row level security;
alter table public.app_config enable row level security;
alter table public.subscription_payments enable row level security;

create policy "profiles_select" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy "profiles_update_own" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles_update_admin" on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "quotes_own" on public.quotes for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "tx_own" on public.transactions for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "config_select" on public.app_config for select to authenticated using (true);
create policy "config_update_admin" on public.app_config for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "pay_select" on public.subscription_payments for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy "pay_insert_own" on public.subscription_payments for insert to authenticated
  with check (user_id = auth.uid());
create policy "pay_update_admin" on public.subscription_payments for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- 4. TU USUARIO ADMIN (cámbialo por tu correo y ejecútalo después de registrarte)
-- update public.profiles set is_admin = true where email = 'tu@correo.com';
