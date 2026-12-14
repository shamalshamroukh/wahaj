-- WAHAJ Task #5: personal gold savings goals and contribution records.
-- Run this migration in the Supabase SQL Editor for the WAHAJ project.

create table if not exists public.gold_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  monthly_income_kwd numeric(12, 3) not null
    check (monthly_income_kwd >= 0),
  monthly_obligations_kwd numeric(12, 3) not null
    check (monthly_obligations_kwd >= 0),
  target_weight_grams numeric(12, 3) not null
    check (target_weight_grams > 0),
  target_karat smallint not null
    check (target_karat in (24, 22, 21, 18)),
  duration_months integer not null
    check (duration_months > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gold_goals_id_user_id_unique unique (id, user_id)
);

create table if not exists public.gold_goal_contributions (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null,
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  amount_kwd numeric(12, 3) not null
    check (amount_kwd > 0),
  created_at timestamptz not null default now(),
  constraint gold_goal_contributions_goal_owner_fkey
    foreign key (goal_id, user_id)
    references public.gold_goals (id, user_id)
    on delete cascade
);

create index if not exists gold_goals_user_created_idx
  on public.gold_goals (user_id, created_at desc);

create index if not exists gold_goal_contributions_user_goal_created_idx
  on public.gold_goal_contributions (user_id, goal_id, created_at desc);

alter table public.gold_goals enable row level security;
alter table public.gold_goal_contributions enable row level security;

drop policy if exists gold_goals_own_access on public.gold_goals;
create policy gold_goals_own_access
  on public.gold_goals
  for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists gold_goal_contributions_own_access
  on public.gold_goal_contributions;
create policy gold_goal_contributions_own_access
  on public.gold_goal_contributions
  for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create or replace function public.set_gold_goal_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists gold_goals_set_updated_at on public.gold_goals;
create trigger gold_goals_set_updated_at
  before update on public.gold_goals
  for each row
  execute function public.set_gold_goal_updated_at();

grant select, insert, update, delete
  on public.gold_goals, public.gold_goal_contributions
  to authenticated;

revoke all on function public.set_gold_goal_updated_at() from public, anon;
grant execute on function public.set_gold_goal_updated_at() to authenticated;
