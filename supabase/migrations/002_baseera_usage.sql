-- BASEERA per-user request slots. Apply this migration in the Supabase SQL Editor
-- before enabling the authenticated AI report endpoint.
create table if not exists public.baseera_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  minute_bucket timestamptz not null,
  minute_slot smallint not null check (minute_slot between 1 and 3),
  day_bucket date not null,
  day_slot smallint not null check (day_slot between 1 and 20),
  created_at timestamptz not null default now(),
  constraint baseera_usage_minute_slot_pk primary key (user_id, minute_bucket, minute_slot),
  constraint baseera_usage_day_slot_unique unique (user_id, day_bucket, day_slot)
);

create index if not exists baseera_usage_user_day_idx
  on public.baseera_usage (user_id, day_bucket);

alter table public.baseera_usage enable row level security;

revoke all on table public.baseera_usage from public, anon, authenticated;
grant usage on schema public to authenticated;
grant select on table public.baseera_usage to authenticated;
grant delete on table public.baseera_usage to authenticated;
grant insert (user_id, minute_bucket, minute_slot, day_bucket, day_slot)
  on table public.baseera_usage to authenticated;

drop policy if exists "Users can read their own BASEERA usage" on public.baseera_usage;
create policy "Users can read their own BASEERA usage"
  on public.baseera_usage
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can clean up expired BASEERA usage" on public.baseera_usage;
create policy "Users can clean up expired BASEERA usage"
  on public.baseera_usage
  for delete
  to authenticated
  using (
    (select auth.uid()) = user_id
    and day_bucket < (now() at time zone 'UTC')::date - 30
  );

drop policy if exists "Users can claim their own BASEERA usage slots" on public.baseera_usage;
create policy "Users can claim their own BASEERA usage slots"
  on public.baseera_usage
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and minute_bucket = (
      date_trunc('minute', now() at time zone 'UTC') at time zone 'UTC'
    )
    and day_bucket = (now() at time zone 'UTC')::date
  );
