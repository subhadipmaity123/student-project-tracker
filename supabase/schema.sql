-- Per-account project tracker snapshot storage.
-- Run this in Supabase SQL Editor after enabling Supabase Auth email/password sign-in.
create table if not exists public.tracker_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null default '{"students": [], "groups": [], "members": [], "visits": []}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.tracker_accounts enable row level security;
revoke all on public.tracker_accounts from public, anon, authenticated;
grant select, insert, update, delete on public.tracker_accounts to service_role;
