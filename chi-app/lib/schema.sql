-- CHI Database Schema
-- Run this in your Supabase SQL editor

-- ============================================================
-- TABLES (all created first to avoid forward reference errors)
-- ============================================================

-- Profiles (extends Supabase auth.users)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  full_name text not null default '',
  role text not null default 'submitter' check (role in ('submitter', 'leader', 'admin')),
  created_at timestamptz default now()
);

-- Accounts (clients)
create table public.accounts (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  created_at timestamptz default now()
);

-- User <-> Account assignments
create table public.user_accounts (
  user_id uuid references public.profiles(id) on delete cascade,
  account_id uuid references public.accounts(id) on delete cascade,
  primary key (user_id, account_id)
);

-- Weekly Pulses
create table public.pulses (
  id uuid default gen_random_uuid() primary key,
  account_id uuid references public.accounts(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  week_of date not null,
  relationship_score integer not null check (relationship_score between 1 and 10),
  strategic_score integer not null check (strategic_score between 1 and 10),
  delivery_score integer not null check (delivery_score between 1 and 10),
  creative_score integer not null check (creative_score between 1 and 10),
  team_score integer not null check (team_score between 1 and 10),
  value_score integer not null check (value_score between 1 and 10),
  open_pulse text not null default '',
  created_at timestamptz default now(),
  unique (account_id, user_id, week_of)
);

-- AI-generated weekly summaries per account
create table public.pulse_summaries (
  id uuid default gen_random_uuid() primary key,
  account_id uuid references public.accounts(id) on delete cascade not null,
  week_of date not null,
  ai_summary text not null default '',
  sentiment text not null default 'neutral' check (sentiment in ('positive', 'neutral', 'concerning', 'critical')),
  avg_relationship numeric(4,2) not null default 0,
  avg_strategic numeric(4,2) not null default 0,
  avg_delivery numeric(4,2) not null default 0,
  avg_creative numeric(4,2) not null default 0,
  avg_team numeric(4,2) not null default 0,
  avg_value numeric(4,2) not null default 0,
  avg_overall numeric(4,2) not null default 0,
  pulse_count integer not null default 0,
  created_at timestamptz default now(),
  unique (account_id, week_of)
);

-- Daily Tasks
create table public.tasks (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  description text not null default '',
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  due_date date,
  completed_at timestamptz,
  created_at timestamptz default now()
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table public.profiles enable row level security;
alter table public.accounts enable row level security;
alter table public.user_accounts enable row level security;
alter table public.pulses enable row level security;
alter table public.pulse_summaries enable row level security;
alter table public.tasks enable row level security;

-- Profiles policies
create policy "Users can view their own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Leaders and admins can view all profiles"
  on public.profiles for select
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('leader', 'admin')
    )
  );

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Accounts policies
create policy "Users can view accounts they belong to"
  on public.accounts for select
  using (
    exists (
      select 1 from public.user_accounts
      where account_id = accounts.id and user_id = auth.uid()
    )
    or
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('leader', 'admin')
    )
  );

create policy "Admins can manage accounts"
  on public.accounts for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- User accounts policies
create policy "Users can see their own account assignments"
  on public.user_accounts for select
  using (user_id = auth.uid());

create policy "Leaders and admins can see all assignments"
  on public.user_accounts for select
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('leader', 'admin')
    )
  );

create policy "Admins can manage assignments"
  on public.user_accounts for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- Pulses policies
create policy "Users can submit pulses for their accounts"
  on public.pulses for insert
  with check (
    auth.uid() = user_id and
    exists (
      select 1 from public.user_accounts
      where user_id = auth.uid() and account_id = pulses.account_id
    )
  );

create policy "Users can view pulses for their accounts"
  on public.pulses for select
  using (
    exists (
      select 1 from public.user_accounts
      where user_id = auth.uid() and account_id = pulses.account_id
    )
    or
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('leader', 'admin')
    )
  );

create policy "Users can update their own pulses"
  on public.pulses for update
  using (auth.uid() = user_id);

-- Pulse summaries policies
create policy "Users can view summaries for their accounts"
  on public.pulse_summaries for select
  using (
    exists (
      select 1 from public.user_accounts
      where user_id = auth.uid() and account_id = pulse_summaries.account_id
    )
    or
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('leader', 'admin')
    )
  );

create policy "Service role can manage summaries"
  on public.pulse_summaries for all
  using (true);

-- Tasks policies
create policy "Users can manage their own tasks"
  on public.tasks for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================
-- AUTO-CREATE PROFILE ON SIGNUP
-- ============================================================

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
