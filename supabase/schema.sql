-- Flow OS v1.1, for a NEW Supabase project: run once in Supabase > SQL Editor. Safe to run again.
-- Already running v1.0? Run migrations/v1.1.sql instead.

create table if not exists public.work_shifts (
  id               uuid primary key default gen_random_uuid(),
  title            text not null check (length(trim(title)) > 0),
  location         text not null default '',
  shift_date       date not null,                      -- the day the shift starts
  start_time       time not null,
  end_time         time not null,                      -- earlier than start_time = ends the next day
  pay_type         text not null default 'hourly' check (pay_type in ('hourly', 'global')),
  hourly_rate      numeric(10, 2) not null default 0 check (hourly_rate >= 0),
  global_pay       numeric(10, 2) not null default 0 check (global_pay >= 0),
  cash_bonus       numeric(10, 2) not null default 0 check (cash_bonus >= 0),
  bonus_to_wallet  boolean not null default false,
  notes            text not null default '',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint work_shifts_times_differ check (start_time <> end_time)
);

create table if not exists public.cash_transactions (
  id          uuid primary key default gen_random_uuid(),
  direction   text not null check (direction in ('in', 'out')),
  amount      numeric(10, 2) not null check (amount > 0),
  category    text not null,
  sub_category text,                                   -- optional second level, expenses only
  note        text not null default '',
  tx_date     date not null default ((now() at time zone 'Asia/Jerusalem')::date),
  -- Set only on the cash-in created by "הוסף גם לארנק המזומן". Goes away with its shift.
  shift_id    uuid unique references public.work_shifts (id) on delete cascade,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Settings that follow you between devices, such as your own sub-tags
create table if not exists public.app_settings (
  id          text primary key,
  value       jsonb not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists work_shifts_date_idx on public.work_shifts (shift_date desc);
create index if not exists cash_transactions_date_idx on public.cash_transactions (tx_date desc);

-- Keep updated_at current on every edit
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists work_shifts_updated_at on public.work_shifts;
create trigger work_shifts_updated_at
  before update on public.work_shifts
  for each row execute function public.set_updated_at();

drop trigger if exists cash_transactions_updated_at on public.cash_transactions;
create trigger cash_transactions_updated_at
  before update on public.cash_transactions
  for each row execute function public.set_updated_at();

drop trigger if exists app_settings_updated_at on public.app_settings;
create trigger app_settings_updated_at
  before update on public.app_settings
  for each row execute function public.set_updated_at();

-- Supabase no longer exposes new tables to the API by default, so grant access explicitly
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.work_shifts to anon, authenticated;
grant select, insert, update, delete on public.cash_transactions to anon, authenticated;
grant select, insert, update, delete on public.app_settings to anon, authenticated;

-- Personal use, no login: whoever holds the project URL and the anon key has full access
-- to these tables. Both values ship inside the deployed site, so keep its address private.
alter table public.work_shifts enable row level security;
alter table public.cash_transactions enable row level security;
alter table public.app_settings enable row level security;

drop policy if exists "personal full access" on public.work_shifts;
create policy "personal full access" on public.work_shifts
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "personal full access" on public.cash_transactions;
create policy "personal full access" on public.cash_transactions
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "personal full access" on public.app_settings;
create policy "personal full access" on public.app_settings
  for all to anon, authenticated using (true) with check (true);
