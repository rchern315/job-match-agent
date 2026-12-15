-- Job-match agent: initial schema.
-- Run this in the Supabase SQL editor (or with `supabase db push`).

-- One row per user: their resume and search preferences.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  headline text,
  resume_text text,
  resume_profile jsonb,          -- structured profile Claude pulled from the resume
  preferences jsonb not null default '{}'::jsonb,
  discoverable boolean not null default false, -- for the future recruiter marketplace; off unless the user opts in
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Shared job listings, saved once no matter how many users see them.
create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  source text not null,          -- jsearch | greenhouse | lever
  external_id text not null,
  title text not null,
  company text not null,
  location text,
  remote boolean,
  description text not null,
  apply_url text,
  publisher text,                -- e.g. LinkedIn, Indeed, or the company site
  posted_at timestamptz,
  salary_min numeric,
  salary_max numeric,
  created_at timestamptz not null default now(),
  unique (source, external_id)
);

-- Each search a user runs, in their own words plus what Claude understood.
create table public.searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  query_text text not null,
  intent jsonb not null,
  jobs_found int not null default 0,
  jobs_scored int not null default 0,
  created_at timestamptz not null default now()
);
create index searches_user_created on public.searches (user_id, created_at desc);

-- A job scored for one user, and the tailored documents once made.
create table public.matches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  job_id uuid not null references public.jobs (id) on delete cascade,
  search_id uuid references public.searches (id) on delete set null,
  score int not null check (score between 0 and 100),
  summary text not null,
  strengths jsonb not null default '[]'::jsonb,
  gaps jsonb not null default '[]'::jsonb,
  status text not null default 'new'
    check (status in ('new', 'tailored', 'approved', 'applied', 'skipped')),
  tailored_resume text,
  cover_letter text,
  changes jsonb,                 -- what the tailoring changed, and where each change came from
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, job_id)
);
create index matches_user_score on public.matches (user_id, score desc);

-- Row-level security: users only ever see their own rows.
alter table public.profiles enable row level security;
alter table public.jobs enable row level security;
alter table public.searches enable row level security;
alter table public.matches enable row level security;

create policy "own profile: read" on public.profiles for select using (auth.uid() = id);
create policy "own profile: insert" on public.profiles for insert with check (auth.uid() = id);
create policy "own profile: update" on public.profiles for update using (auth.uid() = id);

-- Signed-in users can read job listings; only the server (secret key) writes them.
create policy "jobs: read when signed in" on public.jobs for select to authenticated using (true);

create policy "own searches: read" on public.searches for select using (auth.uid() = user_id);

create policy "own matches: read" on public.matches for select using (auth.uid() = user_id);
create policy "own matches: update" on public.matches for update using (auth.uid() = user_id);

-- Create a profile row automatically when someone signs up.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep updated_at current.
create function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
create trigger matches_touch before update on public.matches
  for each row execute function public.touch_updated_at();
