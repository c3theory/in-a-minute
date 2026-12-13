-- Gimme a Minute: Supabase schema. Run once in the SQL editor of a NEW project (see docs/SETUP-CHECKLIST.md).
-- Parent accounts only. Children never have accounts; profiles hold a nickname and age band inside the JSON snapshot.

create table if not exists public.family_snapshots (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  schema_version int not null default 1,
  updated_at timestamptz not null default now(),
  constraint snapshot_size check (pg_column_size(data) < 500000)
);

create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  stripe_customer_id text unique,
  stripe_subscription_id text,
  status text not null default 'none',
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  updated_at timestamptz not null default now()
);

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists family_snapshots_touch on public.family_snapshots;
create trigger family_snapshots_touch before insert or update on public.family_snapshots
  for each row execute function public.touch_updated_at();

alter table public.family_snapshots enable row level security;
alter table public.subscriptions enable row level security;

revoke all on public.family_snapshots, public.subscriptions from anon;
grant select, insert, update, delete on public.family_snapshots to authenticated;
grant select on public.subscriptions to authenticated;   -- writes only via the service role (Stripe webhook)

drop policy if exists "own snapshot select" on public.family_snapshots;
drop policy if exists "own snapshot insert" on public.family_snapshots;
drop policy if exists "own snapshot update" on public.family_snapshots;
drop policy if exists "own snapshot delete" on public.family_snapshots;
create policy "own snapshot select" on public.family_snapshots for select to authenticated using (auth.uid() = user_id);
create policy "own snapshot insert" on public.family_snapshots for insert to authenticated with check (auth.uid() = user_id);
create policy "own snapshot update" on public.family_snapshots for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own snapshot delete" on public.family_snapshots for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "own subscription select" on public.subscriptions;
create policy "own subscription select" on public.subscriptions for select to authenticated using (auth.uid() = user_id);
