-- Creators Hub (Pakistani YouTube Creators Community & Watch-Time Exchange)
-- Run this SQL in your Supabase SQL Editor.

create extension if not exists "pgcrypto";

-- 1. Profiles table
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  whatsapp_number text not null,
  full_name text not null default '',
  channel_name text not null default '',
  coins integer not null default 0 check (coins >= 0),
  welcome_task_completed boolean not null default false,
  last_seen_at timestamptz not null default now(),
  last_daily_checkin date,
  daily_streak integer not null default 0,
  is_banned boolean not null default false,
  membership_tier text not null default 'free' check (membership_tier in ('free', 'pro')),
  referral_code text unique not null,
  referred_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 2. Campaigns table (Video Watch-Time & Channel Subscribe/Like)
create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('video', 'channel')),
  title text not null,
  url text not null,
  youtube_id text not null,
  coins_per_action integer not null check (coins_per_action >= 5 and coins_per_action <= 500),
  target_actions integer not null check (target_actions >= 1 and target_actions <= 10000),
  completed_actions integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_campaigns_active_type on public.campaigns (is_active, type, created_at desc);

-- 3. Watch Logs (Anti-cheat: same IP cannot watch same video within 3 days)
create table if not exists public.watch_logs (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  watcher_id uuid not null references public.profiles(id) on delete cascade,
  ip_address text not null,
  seconds_watched integer not null,
  duration_seconds integer not null,
  coins_awarded integer not null,
  watched_at timestamptz not null default now()
);

create index if not exists idx_watch_logs_ip_campaign on public.watch_logs (campaign_id, ip_address, watched_at desc);
create index if not exists idx_watch_logs_watcher on public.watch_logs (watcher_id, watched_at desc);

-- 4. Subscribe & Like Logs
create table if not exists public.subscribe_logs (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  subscriber_id uuid not null references public.profiles(id) on delete cascade,
  ip_address text not null,
  coins_awarded integer not null,
  created_at timestamptz not null default now(),
  unique (campaign_id, subscriber_id)
);

-- 5. Coin Transactions Ledger
create table if not exists public.coin_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount integer not null,
  type text not null check (type in ('signup_bonus', 'referral_bonus', 'watch_earn', 'subscribe_earn', 'campaign_spend', 'campaign_refund', 'daily_bonus', 'admin_gift', 'store_purchase')),
  description text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_coin_tx_user on public.coin_transactions (user_id, created_at desc);

-- 6. App Settings (Secret Admin Panel configuration)
create table if not exists public.app_settings (
  id integer primary key default 1 check (id = 1),
  welcome_channel_url text not null default 'https://www.youtube.com/@CreatorsHubPK',
  welcome_video_url text not null default 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  welcome_bonus_coins integer not null default 100 check (welcome_bonus_coins >= 0 and welcome_bonus_coins <= 10000),
  min_view_coins integer not null default 2 check (min_view_coins >= 1),
  view_coins_per_20s integer not null default 10 check (view_coins_per_20s >= 1),
  like_coins integer not null default 100 check (like_coins >= 1),
  subscribe_coins integer not null default 200 check (subscribe_coins >= 1),
  comment_coins integer not null default 100 check (comment_coins >= 1),
  updated_at timestamptz not null default now()
);

insert into public.app_settings (id, welcome_channel_url, welcome_video_url, welcome_bonus_coins)
values (1, 'https://www.youtube.com/@CreatorsHubPK', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 100)
on conflict (id) do nothing;

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.campaigns enable row level security;
alter table public.watch_logs enable row level security;
alter table public.subscribe_logs enable row level security;
alter table public.coin_transactions enable row level security;
alter table public.app_settings enable row level security;

create policy "Anyone authenticated can read app settings"
  on public.app_settings for select
  to authenticated
  using (true);

-- Grants for Supabase API roles
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;

-- Profiles policies
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Campaigns policies
create policy "Authenticated users can view active campaigns"
  on public.campaigns for select
  to authenticated
  using (is_active = true or auth.uid() = user_id);

-- Watch & Subscribe logs policies
create policy "Users can view own watch logs"
  on public.watch_logs for select
  using (auth.uid() = watcher_id);

create policy "Users can view own subscribe logs"
  on public.subscribe_logs for select
  using (auth.uid() = subscriber_id);

create policy "Users can view own coin transactions"
  on public.coin_transactions for select
  using (auth.uid() = user_id);

-- 7. Store Orders (JazzCash / Easypaisa Coin & Pro Packages)
create table if not exists public.store_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  package_name text not null,
  amount_pkr integer not null,
  coins_amount integer not null,
  grants_pro boolean not null default false,
  payment_method text not null check (payment_method in ('JazzCash', 'Easypaisa')),
  trx_id text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

alter table public.store_orders enable row level security;

create policy "Users can view own store orders"
  on public.store_orders for select
  using (auth.uid() = user_id);

grant all on table public.store_orders to anon, authenticated, service_role;
