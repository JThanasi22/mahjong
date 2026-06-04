create extension if not exists "uuid-ossp";

create table if not exists profiles (
  id uuid primary key default uuid_generate_v4(),
  clerk_user_id text unique not null,
  display_name text,
  total_points bigint not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists game_runs (
  id uuid primary key default uuid_generate_v4(),
  profile_id uuid not null references profiles(id) on delete cascade,
  tier text not null,
  seed text not null,
  points_earned int not null,
  duration_ms int,
  completed_at timestamptz not null default now()
);

create index if not exists game_runs_profile_id_idx on game_runs(profile_id);
create index if not exists profiles_total_points_idx on profiles(total_points desc);

alter table profiles enable row level security;
alter table game_runs enable row level security;

create policy "Public read profiles for leaderboard"
  on profiles for select
  using (true);

create policy "Public read game runs"
  on game_runs for select
  using (true);
