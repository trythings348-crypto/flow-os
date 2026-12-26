-- Flow OS v1.0 -> v1.1. Run once in Supabase > SQL Editor, BEFORE deploying the v1.1 code.
-- Nothing is dropped or deleted, amounts and dates are not touched, and it is safe to run again.

begin;

-- 1. Second category level, plus a copy of the v1.0 category name of every entry that is remapped
alter table public.cash_transactions add column if not exists sub_category text;
alter table public.cash_transactions add column if not exists category_v1 text;

-- 2. Map the v1.0 expense categories. Cash-ins and "פער / לא מתועד" entries stay as they are.
update public.cash_transactions as tx
set category_v1  = tx.category,
    category     = map.main,
    sub_category = map.sub
from (values
  ('דלק',        'רכב',  'דלק'),
  ('חניה / רכב', 'רכב',  'חניה'),
  ('בילויים',    'פנאי', 'בילויים'),
  ('אוכל',       'אישי', 'סופר / אוכל'),
  ('קניות',      'אישי', 'קניות / בגדים'),
  ('שונות',      'אישי', 'שונות')
) as map (old, main, sub)
where tx.direction = 'out'
  and tx.category = map.old;

-- 3. Settings that follow you between devices (your own sub-tags)
create table if not exists public.app_settings (
  id          text primary key,
  value       jsonb not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create or replace trigger app_settings_updated_at
  before update on public.app_settings
  for each row execute function public.set_updated_at();

-- Same personal-use access as the two existing tables
grant select, insert, update, delete on public.app_settings to anon, authenticated;
alter table public.app_settings enable row level security;

do $$
begin
  if not exists (
    select from pg_policies
    where schemaname = 'public' and tablename = 'app_settings' and policyname = 'personal full access'
  ) then
    create policy "personal full access" on public.app_settings
      for all to anon, authenticated using (true) with check (true);
  end if;
end;
$$;

commit;

-- Let the API see the new columns right away
notify pgrst, 'reload schema';

-- 4. Check: every expense, by its old and new category
select coalesce(category_v1, category) as v1_category,
       category,
       sub_category,
       count(*)    as entries,
       sum(amount) as total
from public.cash_transactions
where direction = 'out'
group by 1, 2, 3
order by 2, 3;
