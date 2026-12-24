-- KINORA — Unified Cross-Device Cloud Account Sync Schema & RLS
-- Enables saving and syncing all user data (Workouts, Weekly Planner, AI Coach,
-- Calisthenics Academy, KINORA Run, and FuelScan Nutrition) across PC and Mobile.

create table if not exists public.kinora_user_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text not null default 'Athlete',
  app_state_json jsonb not null default '{}'::jsonb,
  run_state_json jsonb not null default '{}'::jsonb,
  nutrition_state_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.kinora_user_workspaces enable row level security;

create policy "Users select own kinora workspace"
  on public.kinora_user_workspaces
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users insert own kinora workspace"
  on public.kinora_user_workspaces
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users update own kinora workspace"
  on public.kinora_user_workspaces
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users delete own kinora workspace"
  on public.kinora_user_workspaces
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
