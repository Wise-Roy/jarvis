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

-- Learning: modules of day-wise sub-modules, shared by every user and edited only by the admin (OUTREACH_USER_ID on the server).
-- Deletes only set archived_at, so notes written for a removed day are hidden, never lost.
create table if not exists public.learning_modules (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  position int not null default 0,
  created_at timestamptz not null default now(),
  archived_at timestamptz
);
alter table public.learning_modules enable row level security;

create table if not exists public.learning_submodules (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.learning_modules on delete cascade,
  title text not null,
  day_number int not null check (day_number between 1 and 366),
  position int not null default 0,
  archived_at timestamptz
);
create index if not exists learning_submodules_module on public.learning_submodules (module_id);
alter table public.learning_submodules enable row level security;

-- 'notes' modules have day-wise sub-modules; 'vocab' modules have words instead.
alter table public.learning_modules add column if not exists kind text not null default 'notes' check (kind in ('notes', 'vocab'));

-- Vocabulary words, shared by every user and edited only by the admin. Deletes archive the row, like sub-modules.
create table if not exists public.learning_words (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.learning_modules on delete cascade,
  day_number int not null check (day_number between 1 and 366),
  position int not null default 0,
  word text not null,
  part_of_speech text not null,
  pronunciation text not null,
  meaning text not null,
  examples text[] not null,
  archived_at timestamptz
);
create index if not exists learning_words_module on public.learning_words (module_id);
alter table public.learning_words enable row level security;

-- Vocabulary progress: each user's learned flags, own sentences and day completion dates, one row per user.
create table if not exists public.vocab (
  user_id uuid primary key references public.users on delete cascade,
  items jsonb not null default '[]'
);
alter table public.vocab enable row level security;

-- Learning notes: each user's notes, one row per user. A note's completedOn (the user's local date) drives the streak.
create table if not exists public.learning (
  user_id uuid primary key references public.users on delete cascade,
  items jsonb not null default '[]'
);
alter table public.learning enable row level security;

-- PP (Productivity Progress): each user's categories, activity log, goals, weekly reviews and score settings, one row per user.
-- Hours, scores and goal progress are never stored; the app computes them from the activities.
create table if not exists public.pp (
  user_id uuid primary key references public.users on delete cascade,
  items jsonb not null default '{}'
);
alter table public.pp enable row level security;
