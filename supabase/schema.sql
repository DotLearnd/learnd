-- LearnD database. Paste this whole file into Supabase > SQL Editor > New query, then Run.
-- It is safe to run again: it only creates what is missing.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  handle text unique check (handle ~ '^[a-z0-9_-]{3,24}$'),
  display_name text check (char_length(display_name) <= 60),
  roles text[] not null default '{}',
  companies text[] not null default '{}',
  extra_modules text[] not null default '{}',
  level text check (level in ('beginner', 'intermediate', 'advanced')),
  placement_score int,
  interview_date date,
  daily_hours numeric(4, 1) not null default 2 check (daily_hours between 0.25 and 16),
  onboarded boolean not null default false,
  is_public boolean not null default true,
  plan_start_day date,
  plan_start_minutes int,
  points int not null default 0 check (points >= 0),
  streak int not null default 0,
  longest_streak int not null default 0,
  solved int not null default 0,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  item_key text not null check (char_length(item_key) <= 120),
  done_at timestamptz not null default now(),
  score int,
  max_score int,
  primary key (user_id, item_key)
);

create table if not exists public.activity (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  count int not null default 0 check (count >= 0),
  primary key (user_id, day)
);

alter table public.profiles enable row level security;
alter table public.progress enable row level security;
alter table public.activity enable row level security;

-- Profiles: only you can read your full row (it holds your interview date and goals).
-- Others see just the public columns, through the public_profiles view further down.
-- is_admin can only be set from the Supabase dashboard (see the trigger below).
drop policy if exists "profiles readable" on public.profiles;
drop policy if exists "profiles read own" on public.profiles;
create policy "profiles read own" on public.profiles for select using (auth.uid() = id);
drop policy if exists "profiles insert own" on public.profiles;
create policy "profiles insert own" on public.profiles for insert with check (auth.uid() = id);
drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- True when a user's profile is public. Runs with the table owner's rights so the
-- policies below can check it without opening the profiles table to everyone.
create or replace function public.is_public_profile(uid uuid) returns boolean
  language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = uid and is_public);
$$;

-- Progress and activity: yours to write; readable by others only when your profile is public.
drop policy if exists "progress readable" on public.progress;
create policy "progress readable" on public.progress for select using (
  auth.uid() = user_id or public.is_public_profile(user_id));
drop policy if exists "progress write own" on public.progress;
create policy "progress write own" on public.progress for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "activity readable" on public.activity;
create policy "activity readable" on public.activity for select using (
  auth.uid() = user_id or public.is_public_profile(user_id));
drop policy if exists "activity write own" on public.activity;
create policy "activity write own" on public.activity for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Users cannot make themselves admins.
create or replace function public.protect_admin_flag() returns trigger language plpgsql as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' and current_user not in ('postgres', 'supabase_admin') then
    if tg_op = 'INSERT' then new.is_admin := false;
    else new.is_admin := old.is_admin;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists protect_admin_flag on public.profiles;
create trigger protect_admin_flag before insert or update on public.profiles
  for each row execute function public.protect_admin_flag();

-- A profile row appears as soon as someone signs up.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare
  -- GitHub user name when there is one; never anything from the email address, since handles are public.
  base text := regexp_replace(lower(coalesce(new.raw_user_meta_data->>'user_name', 'learner')), '[^a-z0-9_]', '', 'g');
begin
  if char_length(base) < 3 then base := 'learner'; end if;
  insert into public.profiles (id, handle, display_name)
  values (new.id, left(base, 18) || floor(1000 + random() * 9000)::int,
          coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- What anyone can see about a public profile.
create or replace view public.public_profiles as
  select id, handle, display_name, roles, level, points, streak, longest_streak, solved, created_at
  from public.profiles
  where is_public and handle is not null;
grant select on public.public_profiles to anon, authenticated;

-- One global ranking of public profiles.
drop view if exists public.leaderboard;
create view public.leaderboard as
  select handle, display_name, points, streak, solved
  from public.public_profiles
  where points > 0
  order by points desc, solved desc
  limit 100;
grant select on public.leaderboard to anon, authenticated;

-- Lets the settings page check whether a profile name is free, private profiles included.
create or replace function public.handle_taken(h text, me uuid) returns boolean
  language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where handle = h and id <> me);
$$;
grant execute on function public.handle_taken(text, uuid) to authenticated;
