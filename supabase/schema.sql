-- Run in Supabase → SQL Editor. Safe to re-run: it only adds what's missing.
-- Auth is the app's own (Next.js API routes sign JWTs). Only the server touches these tables, with the secret key:
-- RLS is on with no policies, so the publishable key can read nothing.

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  name text not null,
  email text not null,
  phone text not null,
  password_hash text not null,
  created_at timestamptz not null default now()
);
alter table public.users enable row level security;

-- Each user's todo list, one row per user.
create table if not exists public.todos (
  user_id uuid primary key references public.users on delete cascade,
  items jsonb not null default '[]'
);
alter table public.todos enable row level security;

-- Clarity: each user's questions, each with its typed answers, one row per user.
create table if not exists public.clarity (
  user_id uuid primary key references public.users on delete cascade,
  items jsonb not null default '[]'
);
alter table public.clarity enable row level security;

-- Outreach: companies synced daily from the research Google Sheet, each in a green/yellow/red zone. One row per user.
-- Deleted companies stay in items as tombstones ({ deleted: true }) so the sync never adds them back.
create table if not exists public.outreach (
  user_id uuid primary key references public.users on delete cascade,
  items jsonb not null default '[]'
);
alter table public.outreach enable row level security;
