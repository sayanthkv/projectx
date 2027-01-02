-- PennyWise Supabase PostgreSQL Schema with Row Level Security (RLS)
-- Run this in your Supabase SQL Editor to set up the database.

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- 1. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  currency text not null default 'INR',
  monthly_income numeric(14, 2) not null default 0 check (monthly_income >= 0),
  opening_balance numeric(14, 2) not null default 0,
  monthly_budget numeric(14, 2) not null default 0,
  daily_budget numeric(14, 2) not null default 0,
  budget_start_day integer not null default 14 check (budget_start_day between 1 and 31),
  cycle_start_date date null,
  cycle_end_date date null,
  emergency_fund_target numeric(14, 2) not null default 0 check (emergency_fund_target >= 0),
  custom_categories jsonb not null default '[]'::jsonb,
  notification_prefs jsonb not null default '{
    "dailyBudget": true,
    "monthlyLimit": true,
    "subscriptions": true,
    "upcomingBills": true,
    "goalMilestones": true
  }'::jsonb,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. TRANSACTIONS
-- Note: type is 'expense', 'income', 'savings_transfer', or 'savings_withdrawal'
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount numeric(14, 2) not null check (amount <> 0),
  type text not null check (type in ('expense', 'income', 'savings_transfer', 'savings_withdrawal')),
  category text not null,
  description text not null,
  date date not null,
  notes text default '',
  goal_id uuid null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_transactions_user_date on public.transactions(user_id, date desc);

-- 3. BUDGETS (Monthly budget history/overrides)
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  month_key text not null, -- e.g. '2026-12'
  monthly_limit numeric(14, 2) not null check (monthly_limit >= 0),
  start_day integer not null default 1 check (start_day between 1 and 28),
  created_at timestamptz not null default now(),
  unique(user_id, month_key)
);

-- 4. BUDGET CATEGORIES
create table if not exists public.budget_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null,
  monthly_limit numeric(14, 2) not null check (monthly_limit >= 0),
  created_at timestamptz not null default now(),
  unique(user_id, category)
);

-- 5. SAVINGS GOALS
create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  target_amount numeric(14, 2) not null check (target_amount > 0),
  current_amount numeric(14, 2) not null default 0 check (current_amount >= 0),
  target_date date null,
  description text default '',
  icon text not null default 'Target',
  priority text not null default 'medium' check (priority in ('top', 'high', 'medium', 'low')),
  is_emergency_fund boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. SAVINGS CONTRIBUTIONS
create table if not exists public.savings_contributions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null references public.savings_goals(id) on delete cascade,
  amount numeric(14, 2) not null check (amount <> 0),
  type text not null check (type in ('deposit', 'withdrawal')),
  date date not null default current_date,
  note text default '',
  created_at timestamptz not null default now()
);

-- 7. SUBSCRIPTIONS
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  amount numeric(14, 2) not null check (amount <> 0),
  frequency text not null check (frequency in ('weekly', 'monthly', 'quarterly', 'yearly')),
  next_payment_date date not null,
  category text not null default 'Bills',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 8. UPCOMING EXPENSES
create table if not exists public.upcoming_expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  amount numeric(14, 2) not null check (amount <> 0),
  due_date date not null,
  category text not null default 'Bills',
  is_paid boolean not null default false,
  created_at timestamptz not null default now()
);

-- 9. WISHLIST ITEMS
create table if not exists public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  expected_price numeric(14, 2) not null check (expected_price > 0),
  priority text not null check (priority in ('low', 'medium', 'high')),
  purchased boolean not null default false,
  created_at timestamptz not null default now()
);

-- 10. NO SPEND DAYS
create table if not exists public.no_spend_days (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  note text default '',
  created_at timestamptz not null default now(),
  unique(user_id, date)
);

-- 11. LENT / OWED RECORDS ("Friend Owes Me")
create table if not exists public.lent_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  person_name text not null,
  amount numeric(14, 2) not null check (amount > 0),
  description text default '',
  date date not null default current_date,
  is_settled boolean not null default false,
  created_at timestamptz not null default now()
);

-- ROW LEVEL SECURITY (RLS)
alter table public.profiles enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;
alter table public.budget_categories enable row level security;
alter table public.savings_goals enable row level security;
alter table public.savings_contributions enable row level security;
alter table public.subscriptions enable row level security;
alter table public.upcoming_expenses enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.no_spend_days enable row level security;
alter table public.lent_records enable row level security;

-- Profiles policies
create policy "Users can view own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users can insert own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);

-- Helper macro pattern for user_id-scoped tables
create policy "Users manage own transactions" on public.transactions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own budgets" on public.budgets for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own budget_categories" on public.budget_categories for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own savings_goals" on public.savings_goals for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own savings_contributions" on public.savings_contributions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own subscriptions" on public.subscriptions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own upcoming_expenses" on public.upcoming_expenses for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own wishlist_items" on public.wishlist_items for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own no_spend_days" on public.no_spend_days for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own lent_records" on public.lent_records for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Auto-create profile row on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Restrictive table permissions: zero access for anon, RLS-scoped access for authenticated users only
revoke all on all tables in schema public from anon;
grant usage on schema public to authenticated;
grant all on all tables in schema public to authenticated;
grant all on all sequences in schema public to authenticated;
