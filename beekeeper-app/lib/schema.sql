-- Beekeeper App schema
-- Run this in the Supabase SQL editor (or via `supabase db push`).

create extension if not exists "pgcrypto";

-- Apiaries: a physical location holding one or more hives
create table if not exists apiaries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name text not null,
  location text,
  notes text,
  created_at timestamptz not null default now()
);

-- Hives: an individual colony within an apiary
create table if not exists hives (
  id uuid primary key default gen_random_uuid(),
  apiary_id uuid not null references apiaries(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name text not null,
  queen_color text,
  queen_year int,
  source text,
  status text not null default 'active' check (status in ('active', 'dead', 'swarmed', 'sold', 'combined')),
  notes text,
  created_at timestamptz not null default now()
);

-- Inspections: a single visit/log entry for a hive
create table if not exists inspections (
  id uuid primary key default gen_random_uuid(),
  hive_id uuid not null references hives(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  inspected_at date not null default current_date,
  queen_seen boolean,
  eggs_seen boolean,
  brood_pattern text check (brood_pattern in ('solid', 'spotty', 'none')),
  temperament text check (temperament in ('calm', 'normal', 'aggressive')),
  stores text check (stores in ('low', 'moderate', 'full')),
  mite_count int,
  treatment text,
  weather text,
  notes text,
  created_at timestamptz not null default now()
);

-- Tasks: reminders/to-dos for a hive (treatments, feeding, follow-up inspections, etc.)
create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  hive_id uuid not null references hives(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null,
  task_type text not null default 'other' check (task_type in ('inspection', 'treatment', 'feeding', 'equipment', 'other')),
  due_date date,
  done boolean not null default false,
  done_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists hives_apiary_id_idx on hives(apiary_id);
create index if not exists inspections_hive_id_idx on inspections(hive_id);
create index if not exists tasks_hive_id_idx on tasks(hive_id);
create index if not exists tasks_due_date_idx on tasks(due_date) where not done;

alter table apiaries enable row level security;
alter table hives enable row level security;
alter table inspections enable row level security;
alter table tasks enable row level security;

create policy "apiaries_owner_all" on apiaries for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "hives_owner_all" on hives for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "inspections_owner_all" on inspections for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "tasks_owner_all" on tasks for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
