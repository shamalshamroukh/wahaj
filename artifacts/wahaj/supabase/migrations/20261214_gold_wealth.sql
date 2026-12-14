-- WAHAJ Task #6: private personal gold portfolio items and attachments.
-- Run this migration in the Supabase SQL Editor for the WAHAJ project.

create table if not exists public.gold_wealth_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  name text not null
    check (char_length(btrim(name)) between 1 and 120),
  category text not null
    check (category in ('bar', 'coin', 'necklace', 'bracelet', 'ring', 'earrings', 'other')),
  net_weight_grams numeric(12, 3) not null
    check (net_weight_grams > 0),
  karat smallint not null
    check (karat in (24, 22, 21, 18)),
  purchase_price_kwd numeric(12, 3) not null
    check (purchase_price_kwd >= 0),
  purchase_date date not null,
  shop_name text
    check (shop_name is null or char_length(shop_name) <= 120),
  notes text
    check (notes is null or char_length(notes) <= 2000),
  photo_path text,
  receipt_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gold_wealth_photo_path_owner
    check (
      photo_path is null
      or photo_path like user_id::text || '/' || id::text || '/%'
    ),
  constraint gold_wealth_receipt_path_owner
    check (
      receipt_path is null
      or receipt_path like user_id::text || '/' || id::text || '/%'
    )
);

create index if not exists gold_wealth_items_user_purchase_date_idx
  on public.gold_wealth_items (user_id, purchase_date desc, created_at desc);

alter table public.gold_wealth_items enable row level security;

drop policy if exists gold_wealth_items_own_access on public.gold_wealth_items;
create policy gold_wealth_items_own_access
  on public.gold_wealth_items
  for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create or replace function public.set_gold_wealth_item_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists gold_wealth_items_set_updated_at on public.gold_wealth_items;
create trigger gold_wealth_items_set_updated_at
  before update on public.gold_wealth_items
  for each row
  execute function public.set_gold_wealth_item_updated_at();

grant select, insert, update, delete
  on public.gold_wealth_items
  to authenticated;

revoke all on function public.set_gold_wealth_item_updated_at() from public, anon;
grant execute on function public.set_gold_wealth_item_updated_at() to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'wahaj-gold-wealth-photos',
    'wahaj-gold-wealth-photos',
    false,
    8388608,
    array['image/jpeg', 'image/png', 'image/webp']::text[]
  ),
  (
    'wahaj-gold-wealth-receipts',
    'wahaj-gold-wealth-receipts',
    false,
    15728640,
    array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']::text[]
  )
on conflict (id) do update
  set name = excluded.name,
      public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists gold_wealth_photos_owner_read on storage.objects;
create policy gold_wealth_photos_owner_read
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'wahaj-gold-wealth-photos'
    and (storage.foldername(objects.name))[1] = (select auth.uid())::text
    and exists (
      select 1
      from public.gold_wealth_items as item
      where item.user_id = (select auth.uid())
        and item.id::text = (storage.foldername(objects.name))[2]
        and item.photo_path = objects.name
    )
  );

drop policy if exists gold_wealth_photos_owner_upload on storage.objects;
create policy gold_wealth_photos_owner_upload
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'wahaj-gold-wealth-photos'
    and (storage.foldername(objects.name))[1] = (select auth.uid())::text
    and exists (
      select 1
      from public.gold_wealth_items as item
      where item.user_id = (select auth.uid())
        and item.id::text = (storage.foldername(objects.name))[2]
    )
  );

drop policy if exists gold_wealth_photos_owner_delete on storage.objects;
create policy gold_wealth_photos_owner_delete
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'wahaj-gold-wealth-photos'
    and (storage.foldername(objects.name))[1] = (select auth.uid())::text
  );

drop policy if exists gold_wealth_receipts_owner_read on storage.objects;
create policy gold_wealth_receipts_owner_read
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'wahaj-gold-wealth-receipts'
    and (storage.foldername(objects.name))[1] = (select auth.uid())::text
    and exists (
      select 1
      from public.gold_wealth_items as item
      where item.user_id = (select auth.uid())
        and item.id::text = (storage.foldername(objects.name))[2]
        and item.receipt_path = objects.name
    )
  );

drop policy if exists gold_wealth_receipts_owner_upload on storage.objects;
create policy gold_wealth_receipts_owner_upload
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'wahaj-gold-wealth-receipts'
    and (storage.foldername(objects.name))[1] = (select auth.uid())::text
    and exists (
      select 1
      from public.gold_wealth_items as item
      where item.user_id = (select auth.uid())
        and item.id::text = (storage.foldername(objects.name))[2]
    )
  );

drop policy if exists gold_wealth_receipts_owner_delete on storage.objects;
create policy gold_wealth_receipts_owner_delete
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'wahaj-gold-wealth-receipts'
    and (storage.foldername(objects.name))[1] = (select auth.uid())::text
  );
