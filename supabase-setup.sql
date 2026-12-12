-- BillCraft cloud database setup
-- Run this entire script in Supabase Dashboard > SQL Editor > New query.

create table if not exists public.billcraft_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.billcraft_data enable row level security;

drop policy if exists "Users can read their own BillCraft data" on public.billcraft_data;
create policy "Users can read their own BillCraft data"
on public.billcraft_data for select to authenticated
using (auth.uid() = user_id);

drop policy if exists "Users can insert their own BillCraft data" on public.billcraft_data;
create policy "Users can insert their own BillCraft data"
on public.billcraft_data for insert to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Users can update their own BillCraft data" on public.billcraft_data;
create policy "Users can update their own BillCraft data"
on public.billcraft_data for update to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

grant select, insert, update on public.billcraft_data to authenticated;
