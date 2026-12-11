-- ---------- points counted by the database (2026-12-11) ----------
-- Points, streaks and solved counts on profiles are worked out here from the progress and
-- activity rows, so nobody can send their own numbers. The browser only says what was done.
-- What each item is worth lives in public.item_points, loaded by the newest
-- supabase/migrations/*_item_points.sql (generated from the content by `npm run gen:points`).

create table if not exists public.item_points (
  item_key text primary key check (char_length(item_key) <= 120),
  kind text not null check (kind in ('article', 'concept', 'problem', 'quiz', 'placement', 'python')),
  -- Flat points, or for quizzes the points for each correct answer.
  points int not null check (points >= 0),
  -- Quizzes and the placement quiz: the number of questions, the most a score can be.
  max_score int check (max_score >= 0)
);
alter table public.item_points enable row level security;
drop policy if exists "item points readable" on public.item_points;
create policy "item points readable" on public.item_points for select using (true);
revoke all on public.item_points from anon, authenticated;
grant select on public.item_points to anon, authenticated;
grant all on public.item_points to service_role;

-- What one progress key is worth: its row in item_points, or for an article or quiz an admin
-- published (keys a:x/<module>/<slug> and q:x/<module>/<slug>) the 'a:x/*' or 'q:x/*' rule,
-- with the quiz's real question count. Unknown keys give no row, so they are worth nothing.
create or replace function public.item_rule(p_key text, out kind text, out points int, out max_score int)
  language plpgsql stable set search_path = public as $$
declare
  m text[];
begin
  select ip.kind, ip.points, ip.max_score into kind, points, max_score
    from item_points ip where ip.item_key = p_key and ip.item_key not like '%*';
  if found then return; end if;
  m := regexp_match(p_key, '^([aq]):x/([a-z0-9-]{1,40})/([a-z0-9-]{1,80})$');
  if m is null then return; end if;
  select t.kind, t.points, case when t.kind = 'quiz' then jsonb_array_length(c.quiz) end
    into kind, points, max_score
    from content_items c join item_points t on t.item_key = m[1] || ':x/*'
    where c.module_id = m[2] and c.slug = m[3] and c.published;
end $$;

-- Points for one progress row. A quiz scores its stored best score, never more than its
-- real number of questions.
create or replace function public.item_value(p_key text, p_score int) returns int
  language sql stable set search_path = public as $$
  select coalesce(case when r.kind = 'quiz'
                       then least(greatest(coalesce(p_score, 0), 0), coalesce(r.max_score, 0)) * r.points
                       else r.points end, 0)
  from public.item_rule(p_key) r;
$$;
-- Harmless lookups (they show only what item_points and published content already show);
-- the progress check below runs them as the signed-in learner.
grant execute on function public.item_rule(text) to anon, authenticated;
grant execute on function public.item_value(text, int) to anon, authenticated;

-- Progress rows are tidied on the way in: a quiz's question count is the real one, its score
-- stays between 0 and that count, and nothing is finished in the future.
create or replace function public.guard_progress() returns trigger language plpgsql set search_path = public as $$
declare
  r record;
begin
  new.done_at := least(new.done_at, now());
  select * into r from public.item_rule(new.item_key);
  if r.max_score is not null then
    new.max_score := r.max_score;
    new.score := least(greatest(coalesce(new.score, 0), 0), r.max_score);
  elsif new.score is not null then
    new.score := greatest(new.score, 0);
    new.max_score := greatest(coalesce(new.max_score, new.score), new.score);
  end if;
  return new;
end $$;
drop trigger if exists guard_progress on public.progress;
create trigger guard_progress before insert or update on public.progress
  for each row execute function public.guard_progress();

-- The day it is now for a learner, in the time zone on their profile.
create or replace function public.learner_today(uid uuid) returns date
  language sql stable security definer set search_path = public as $$
  select (now() at time zone coalesce((select time_zone from profiles where id = uid), 'UTC'))::date;
$$;
revoke execute on function public.learner_today(uuid) from public, anon, authenticated;

-- Activity can only be recorded for yesterday, today or tomorrow in the learner's time zone
-- (one day either side covers clocks and time zones that are a little off). Rows for other
-- days are skipped without an error, so the app's usual "save everything" upsert still works,
-- and old days cannot be filled in afterwards to make up a streak.
create or replace function public.guard_activity() returns trigger language plpgsql set search_path = public as $$
declare
  today date;
begin
  if coalesce(auth.role(), '') = 'service_role' or current_user in ('postgres', 'supabase_admin') then
    return new;
  end if;
  today := (now() at time zone coalesce((select p.time_zone from profiles p where p.id = new.user_id), 'UTC'))::date;
  new.count := least(new.count, 1000);
  if tg_op = 'INSERT' then
    if new.day not between today - 1 and today + 1 then return null; end if;
  elsif new.day is distinct from old.day or old.day not between today - 1 and today + 1 then
    new.day := old.day;
    new.count := old.count;
  end if;
  return new;
end $$;
drop trigger if exists guard_activity on public.activity;
create trigger guard_activity before insert or update on public.activity
  for each row execute function public.guard_activity();

-- Recounts one learner's points, solved problems and streaks into their profile.
create or replace function public.recompute_user_stats(uid uuid) returns void
  language plpgsql security definer set search_path = public as $$
declare
  today date;
  pts int;
  nsolved int;
  cur int;
  best int;
begin
  if not exists (select 1 from profiles where id = uid) then return; end if;
  -- Until the item list is loaded, leave everyone's numbers as they are.
  if not exists (select 1 from item_points) then return; end if;
  today := public.learner_today(uid);
  select coalesce(sum(public.item_value(g.item_key, g.score)), 0),
         count(*) filter (where ip.kind = 'problem')
    into pts, nsolved
    from progress g left join item_points ip on ip.item_key = g.item_key and ip.item_key not like '%*'
    where g.user_id = uid;
  -- Runs of consecutive active days. The current streak is the run that reaches yesterday or later.
  with days as (
    select day from activity where user_id = uid and count > 0 and day <= today + 1
  ), runs as (
    select max(day) as last_day, count(*)::int as n
    from (select day, day - (row_number() over (order by day))::int as grp from days) d
    group by grp
  )
  select coalesce(max(n) filter (where last_day >= today - 1), 0), coalesce(max(n), 0)
    into cur, best from runs;
  perform set_config('learnd.recompute', 'on', true);
  update profiles
     set points = pts, solved = nsolved, streak = cur, longest_streak = greatest(best, cur)
   where id = uid
     and (points, solved, streak, longest_streak) is distinct from (pts, nsolved, cur, greatest(best, cur));
  perform set_config('learnd.recompute', 'off', true);
end $$;
revoke execute on function public.recompute_user_stats(uuid) from public, anon, authenticated;

-- Recounts everyone (after the item list changes). Run by migrations, not by the app.
create or replace function public.recompute_all_stats() returns int
  language plpgsql security definer set search_path = public as $$
declare
  u uuid;
  n int := 0;
begin
  for u in select id from profiles loop
    perform public.recompute_user_stats(u);
    n := n + 1;
  end loop;
  return n;
end $$;
revoke execute on function public.recompute_all_stats() from public, anon, authenticated;

-- After any change to progress or activity, recount the learners it touched, once per statement.
create or replace function public.recompute_changed_users() returns trigger
  language plpgsql security definer set search_path = public as $$
declare
  u uuid;
begin
  for u in select distinct user_id from changed loop
    perform public.recompute_user_stats(u);
  end loop;
  return null;
end $$;
revoke execute on function public.recompute_changed_users() from public, anon, authenticated;
drop trigger if exists recompute_after_insert on public.progress;
create trigger recompute_after_insert after insert on public.progress
  referencing new table as changed for each statement execute function public.recompute_changed_users();
drop trigger if exists recompute_after_update on public.progress;
create trigger recompute_after_update after update on public.progress
  referencing new table as changed for each statement execute function public.recompute_changed_users();
drop trigger if exists recompute_after_delete on public.progress;
create trigger recompute_after_delete after delete on public.progress
  referencing old table as changed for each statement execute function public.recompute_changed_users();
drop trigger if exists recompute_after_insert on public.activity;
create trigger recompute_after_insert after insert on public.activity
  referencing new table as changed for each statement execute function public.recompute_changed_users();
drop trigger if exists recompute_after_update on public.activity;
create trigger recompute_after_update after update on public.activity
  referencing new table as changed for each statement execute function public.recompute_changed_users();
drop trigger if exists recompute_after_delete on public.activity;
create trigger recompute_after_delete after delete on public.activity
  referencing old table as changed for each statement execute function public.recompute_changed_users();

-- Learners cannot make themselves admins, unban themselves, or set their own points,
-- streaks or solved count (only the recount above may change those).
create or replace function public.protect_admin_flag() returns trigger language plpgsql as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' and current_user not in ('postgres', 'supabase_admin') then
    if tg_op = 'INSERT' then
      new.is_admin := false;
      new.banned := false;
      new.points := 0;
      new.streak := 0;
      new.longest_streak := 0;
      new.solved := 0;
    else
      new.is_admin := old.is_admin;
      new.banned := old.banned;
      if coalesce(current_setting('learnd.recompute', true), '') <> 'on' then
        new.points := old.points;
        new.streak := old.streak;
        new.longest_streak := old.longest_streak;
        new.solved := old.solved;
      end if;
    end if;
  end if;
  return new;
end $$;

-- What anyone can see about a public profile. A streak shows as 0 once a day has been missed,
-- even if the learner has not been back since.
create or replace view public.public_profiles as
  select p.id, p.handle, p.display_name, p.roles, p.level, p.points,
         case when exists (select 1 from public.activity a
                           where a.user_id = p.id and a.count > 0
                             and a.day >= (now() at time zone p.time_zone)::date - 1)
              then p.streak else 0 end as streak,
         p.longest_streak, p.solved, p.created_at
  from public.profiles p
  where p.is_public and p.handle is not null and not p.banned;
grant select on public.public_profiles to anon, authenticated;

-- Your own place in the one global ranking (public profiles only), with your own counted
-- points, streak and solved problems (also when your profile is private).
create or replace function public.my_rank() returns json
  language plpgsql stable security definer set search_path = public as $$
declare
  me record;
  mine record;
  total int;
begin
  select count(*) into total from public_profiles where points > 0;
  select p.points,
         case when exists (select 1 from activity a where a.user_id = p.id and a.count > 0
                             and a.day >= (now() at time zone p.time_zone)::date - 1)
              then p.streak else 0 end as streak,
         p.longest_streak, p.solved
    into mine from profiles p where p.id = auth.uid();
  select id, points, solved into me from public_profiles where id = auth.uid();
  return json_build_object(
    'of', total,
    'rank', case when me.id is null then null else (
      select count(*) + 1 from public_profiles pp
      where pp.points > me.points or (pp.points = me.points and pp.solved > me.solved)) end,
    'points', mine.points, 'streak', mine.streak, 'longest', mine.longest_streak, 'solved', mine.solved);
end $$;
grant execute on function public.my_rank() to authenticated;

-- Count everyone once with the new rules (does nothing until the item list is loaded).
select public.recompute_all_stats();
