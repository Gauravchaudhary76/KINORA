-- FitForm Run — Supabase PostgreSQL Schema & Row Level Security (RLS)
-- Run this script in your Supabase SQL Editor when enabling multi-user cloud features.

create extension if not exists "pgcrypto";

-- 1. Athlete Profiles
create table if not exists public.run_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text not null,
  bio text default '',
  avatar_url text,
  default_privacy text not null default 'followers' check (default_privacy in ('public', 'followers', 'private')),
  hide_start_end boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. Follows Graph
create table if not exists public.run_follows (
  follower_id uuid not null references public.run_profiles(id) on delete cascade,
  following_id uuid not null references public.run_profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

-- 3. Running Activities
create table if not exists public.run_activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.run_profiles(id) on delete cascade,
  title text not null,
  description text default '',
  run_type text not null default 'Easy',
  privacy text not null default 'followers' check (privacy in ('public', 'followers', 'private')),
  hide_start_end boolean not null default true,
  started_at timestamptz not null,
  ended_at timestamptz not null,
  distance_km numeric(8,3) not null check (distance_km >= 0),
  duration_seconds integer not null check (duration_seconds >= 0),
  moving_seconds integer not null check (moving_seconds >= 0),
  avg_pace_min_per_km numeric(6,2) not null default 0,
  best_pace_min_per_km numeric(6,2) not null default 0,
  avg_speed_kmh numeric(6,2) not null default 0,
  calories_burned integer not null default 0,
  elevation_gain_meters integer not null default 0,
  points_json jsonb not null default '[]'::jsonb,
  splits_json jsonb not null default '[]'::jsonb,
  photos_json jsonb not null default '[]'::jsonb,
  notes text default '',
  created_at timestamptz not null default now()
);

-- 4. Kudos & Comments
create table if not exists public.run_kudos (
  activity_id uuid not null references public.run_activities(id) on delete cascade,
  user_id uuid not null references public.run_profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (activity_id, user_id)
);

create table if not exists public.run_comments (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.run_activities(id) on delete cascade,
  user_id uuid not null references public.run_profiles(id) on delete cascade,
  body text not null check (char_length(body) > 0 and char_length(body) <= 500),
  created_at timestamptz not null default now()
);

-- 5. Routes (verified vs user-submitted)
create table if not exists public.run_routes (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.run_profiles(id) on delete cascade,
  name text not null,
  description text default '',
  distance_km numeric(8,3) not null,
  elevation_gain_meters integer not null default 0,
  difficulty text not null default 'Moderate',
  verified boolean not null default false,
  points_json jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 6. Challenges & Participants
create table if not exists public.run_challenges (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.run_profiles(id) on delete cascade,
  title text not null,
  description text default '',
  metric text not null,
  target_value numeric(8,2) not null,
  start_date date not null,
  end_date date not null,
  visibility text not null default 'public' check (visibility in ('public', 'private')),
  invite_code text,
  badge_label text not null default 'Finisher',
  created_at timestamptz not null default now()
);

create table if not exists public.run_challenge_participants (
  challenge_id uuid not null references public.run_challenges(id) on delete cascade,
  user_id uuid not null references public.run_profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (challenge_id, user_id)
);

-- 7. Clubs & Members
create table if not exists public.run_clubs (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.run_profiles(id) on delete cascade,
  name text not null,
  description text default '',
  visibility text not null default 'public' check (visibility in ('public', 'private')),
  invite_code text,
  created_at timestamptz not null default now()
);

create table if not exists public.run_club_members (
  club_id uuid not null references public.run_clubs(id) on delete cascade,
  user_id uuid not null references public.run_profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (club_id, user_id)
);

-- Enable Row Level Security across all tables
alter table public.run_profiles enable row level security;
alter table public.run_follows enable row level security;
alter table public.run_activities enable row level security;
alter table public.run_kudos enable row level security;
alter table public.run_comments enable row level security;
alter table public.run_routes enable row level security;
alter table public.run_challenges enable row level security;
alter table public.run_challenge_participants enable row level security;
alter table public.run_clubs enable row level security;
alter table public.run_club_members enable row level security;

-- Helper check: can viewer see an activity?
create or replace function public.can_view_run_activity(act_user uuid, act_privacy text)
returns boolean
language sql
stable
as $$
  select
    auth.uid() = act_user
    or act_privacy = 'public'
    or (
      act_privacy = 'followers'
      and exists (
        select 1 from public.run_follows f
        where f.follower_id = auth.uid() and f.following_id = act_user
      )
    );
$$;

-- RLS Policies
create policy "Profiles readable by authenticated users"
  on public.run_profiles for select using (true);
create policy "Users insert own profile"
  on public.run_profiles for insert with check (auth.uid() = id);
create policy "Users update own profile"
  on public.run_profiles for update using (auth.uid() = id);

create policy "Follows readable"
  on public.run_follows for select using (true);
create policy "Users manage own follows"
  on public.run_follows for insert with check (auth.uid() = follower_id);
create policy "Users remove own follows"
  on public.run_follows for delete using (auth.uid() = follower_id);

create policy "Activities readable per privacy"
  on public.run_activities for select using (public.can_view_run_activity(user_id, privacy));
create policy "Users insert own activities"
  on public.run_activities for insert with check (auth.uid() = user_id);
create policy "Users update own activities"
  on public.run_activities for update using (auth.uid() = user_id);
create policy "Users delete own activities"
  on public.run_activities for delete using (auth.uid() = user_id);

create policy "Kudos readable when activity visible"
  on public.run_kudos for select using (
    exists (
      select 1 from public.run_activities a
      where a.id = activity_id and public.can_view_run_activity(a.user_id, a.privacy)
    )
  );
create policy "Users toggle own kudos"
  on public.run_kudos for insert with check (auth.uid() = user_id);
create policy "Users delete own kudos"
  on public.run_kudos for delete using (auth.uid() = user_id);

create policy "Comments readable when activity visible"
  on public.run_comments for select using (
    exists (
      select 1 from public.run_activities a
      where a.id = activity_id and public.can_view_run_activity(a.user_id, a.privacy)
    )
  );
create policy "Users insert own comments"
  on public.run_comments for insert with check (auth.uid() = user_id);
create policy "Users delete own comments"
  on public.run_comments for delete using (auth.uid() = user_id);

create policy "Routes readable"
  on public.run_routes for select using (true);
create policy "Users create unverified routes"
  on public.run_routes for insert with check (auth.uid() = created_by and verified = false);
create policy "Users delete own routes"
  on public.run_routes for delete using (auth.uid() = created_by);

create policy "Public or participated challenges readable"
  on public.run_challenges for select using (
    visibility = 'public'
    or created_by = auth.uid()
    or exists (
      select 1 from public.run_challenge_participants p
      where p.challenge_id = id and p.user_id = auth.uid()
    )
  );
create policy "Users create challenges"
  on public.run_challenges for insert with check (auth.uid() = created_by);

create policy "Participants readable"
  on public.run_challenge_participants for select using (true);
create policy "Users join challenges"
  on public.run_challenge_participants for insert with check (auth.uid() = user_id);

create policy "Public or member clubs readable"
  on public.run_clubs for select using (
    visibility = 'public'
    or created_by = auth.uid()
    or exists (
      select 1 from public.run_club_members m
      where m.club_id = id and m.user_id = auth.uid()
    )
  );
create policy "Users create clubs"
  on public.run_clubs for insert with check (auth.uid() = created_by);

create policy "Club members readable"
  on public.run_club_members for select using (true);
create policy "Users join clubs"
  on public.run_club_members for insert with check (auth.uid() = user_id);
create policy "Users leave clubs"
  on public.run_club_members for delete using (auth.uid() = user_id);
