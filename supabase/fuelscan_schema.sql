-- FuelScan — Optional Supabase Sync Schema & Row Level Security (RLS)
-- Note: Food photos are kept locally in IndexedDB by default and never uploaded without user consent.

create table if not exists public.fuelscan_goals (
  user_id uuid primary key references auth.users(id) on delete cascade,
  calories_target integer not null default 2200 check (calories_target >= 1200),
  protein_target_g numeric(6,1) not null default 110,
  carbs_target_g numeric(6,1) not null default 260,
  fat_target_g numeric(6,1) not null default 70,
  fiber_target_g numeric(6,1) not null default 30,
  iron_target_mg numeric(6,1) not null default 14,
  calcium_target_mg numeric(6,1) not null default 1000,
  updated_at timestamptz not null default now()
);

create table if not exists public.fuelscan_diary_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date_key date not null,
  meal_category text not null check (meal_category in ('Breakfast', 'Lunch', 'Evening Snacks', 'Dinner')),
  food_name text not null,
  brand text,
  category text not null,
  serving_grams numeric(7,2) not null check (serving_grams > 0),
  serving_label text not null,
  nutrients_json jsonb not null,
  per_100g_json jsonb not null,
  data_source text not null,
  confidence text not null,
  cooking_method text,
  notes text,
  created_at timestamptz not null default now()
);

alter table public.fuelscan_goals enable row level security;
alter table public.fuelscan_diary_entries enable row level security;

create policy "Users manage own nutrition goals"
  on public.fuelscan_goals for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own food diary entries"
  on public.fuelscan_diary_entries for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
