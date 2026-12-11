-- Row level security tests for LearnD. Run with supabase/tests/run-rls-tests.sh.
-- Two learners (A and B) and one admin (C). Every check raises an error if a rule leaks.
\set ON_ERROR_STOP on
insert into auth.users (id, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', '{"user_name":"alice"}'),
  ('00000000-0000-0000-0000-00000000000b', '{"user_name":"bobby"}'),
  ('00000000-0000-0000-0000-00000000000c', '{"user_name":"carol"}');
update public.profiles set is_admin = true where id = '00000000-0000-0000-0000-00000000000c';
update public.profiles set is_public = false where id = '00000000-0000-0000-0000-00000000000b';

create or replace function pg_temp.as_user(uid text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', uid, false);
  perform set_config('request.jwt.claim.role', case when uid = '' then 'anon' else 'authenticated' end, false);
end $$;
create or replace function pg_temp.expect(ok boolean, what text) returns void language plpgsql as $$
begin
  if not ok then raise exception 'RLS TEST FAILED: %', what; end if;
  raise notice 'ok: %', what;
end $$;

-- A writes own progress
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
insert into public.progress (user_id, item_key) values ('00000000-0000-0000-0000-00000000000a', 'a:dbms/indexes');
select pg_temp.expect((select count(*) from public.progress where user_id = '00000000-0000-0000-0000-00000000000a') = 1, 'learner can write and read own progress');
reset role;

-- B (private profile) writes progress; A must not see or change it
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
set role authenticated;
insert into public.progress (user_id, item_key) values ('00000000-0000-0000-0000-00000000000b', 'a:os/deadlocks');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
select pg_temp.expect((select count(*) from public.progress where user_id = '00000000-0000-0000-0000-00000000000b') = 0, 'cannot read another learner''s private progress');
update public.progress set score = 99 where user_id = '00000000-0000-0000-0000-00000000000b';
delete from public.progress where user_id = '00000000-0000-0000-0000-00000000000b';
do $$ begin
  begin
    insert into public.progress (user_id, item_key) values ('00000000-0000-0000-0000-00000000000b', 'a:forged');
    raise exception 'RLS TEST FAILED: inserted progress for another learner';
  exception when insufficient_privilege then raise notice 'ok: cannot write progress for another learner';
  end;
end $$;
select pg_temp.expect((select count(*) from public.profiles where id <> '00000000-0000-0000-0000-00000000000a') = 0, 'cannot read other profiles rows (goals, interview date)');
update public.profiles set points = 1 where id = '00000000-0000-0000-0000-00000000000b';
update public.profiles set is_admin = true where id = '00000000-0000-0000-0000-00000000000a';
reset role;
select pg_temp.expect((select score from public.progress where user_id = '00000000-0000-0000-0000-00000000000b') is null
  and (select count(*) from public.progress where user_id = '00000000-0000-0000-0000-00000000000b') = 1, 'another learner''s progress unchanged');
select pg_temp.expect((select points from public.profiles where id = '00000000-0000-0000-0000-00000000000b') = 0, 'cannot change another learner''s profile');
select pg_temp.expect(not (select is_admin from public.profiles where id = '00000000-0000-0000-0000-00000000000a'), 'cannot make yourself admin');

-- Public data: anyone (signed out) sees public profiles and leaderboard, not private ones, not base tables
update public.profiles set points = 50 where id in ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b');
select pg_temp.as_user('');
set role anon;
select pg_temp.expect((select count(*) from public.leaderboard) = 1, 'leaderboard shows public profiles only');
select pg_temp.expect((select count(*) from public.public_profiles where handle like 'bobby%') = 0, 'private profile hidden from public view');
do $$ begin
  if (select count(*) from public.profiles) > 0 then raise exception 'FAIL: signed-out visitors can read the profiles table'; end if;
  raise notice 'ok: signed-out visitors cannot read the profiles table';
exception when insufficient_privilege then raise notice 'ok: signed-out visitors cannot read the profiles table';
end $$;
reset role;

-- Comments: anyone reads, only the author edits or deletes, signed-out cannot post
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
insert into public.comments (target, body, user_id) values ('article:dbms/indexes', 'Great article', '00000000-0000-0000-0000-00000000000a');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
set role authenticated;
update public.comments set body = 'hacked';
delete from public.comments;
do $$ begin
  begin
    insert into public.comments (target, body, user_id) values ('article:dbms/indexes', 'as alice', '00000000-0000-0000-0000-00000000000a');
    raise exception 'RLS TEST FAILED: posted a comment as someone else';
  exception when insufficient_privilege then raise notice 'ok: cannot post as someone else';
  end;
end $$;
reset role;
select pg_temp.expect((select body from public.comments) = 'Great article', 'another learner cannot edit or delete a comment');
select pg_temp.as_user('');
set role anon;
select pg_temp.expect((select count(*) from public.comments_public) = 1, 'signed-out visitors can read comments');
do $$ begin
  begin
    insert into public.comments (target, body, user_id) values ('article:x', 'anon', '00000000-0000-0000-0000-00000000000a');
    raise exception 'RLS TEST FAILED: signed-out visitor posted';
  exception when insufficient_privilege then raise notice 'ok: signed-out visitors cannot post';
  end;
end $$;
reset role;

-- Experiences: author only
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
insert into public.experiences (company, role, year, result, difficulty, body, user_id)
  values ('amazon', 'SDE-1', 2026, 'offer', 3, 'Two DSA rounds and a bar raiser round focused on leadership principles.', '00000000-0000-0000-0000-00000000000a');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
set role authenticated;
update public.experiences set body = 'changed by someone else';
reset role;
select pg_temp.expect((select body from public.experiences) like 'Two DSA%', 'another learner cannot edit an experience');

-- Reports: signed-in can report, only admins read all reports
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
set role authenticated;
insert into public.reports (target_type, target_id, reason, reporter)
  select 'comment', id, 'spam', '00000000-0000-0000-0000-00000000000b' from public.comments_public limit 1;
select pg_temp.expect((select count(*) from public.reports) = 1, 'a learner can report a post and see their own report');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
select pg_temp.expect((select count(*) from public.reports) = 0, 'a learner cannot read other people''s reports');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
set role authenticated;
select pg_temp.expect((select count(*) from public.reports) = 1, 'admin can read reports');
update public.comments set hidden = true;
reset role;
select pg_temp.expect((select hidden from public.comments), 'admin can hide a post');

-- Content items: only admins write; learners see published only
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
do $$ begin
  begin
    insert into public.content_items (module_id, slug, title, body, published) values ('dbms', 'x', 'X', 'body', true);
    raise exception 'RLS TEST FAILED: learner wrote admin content';
  exception when insufficient_privilege or check_violation or not_null_violation then raise notice 'ok: learners cannot write content';
  end;
end $$;
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
set role authenticated;
insert into public.content_items (module_id, slug, title, body, published) values ('dbms', 'draft-one', 'Draft', 'body', false);
reset role;
select pg_temp.as_user('');
set role anon;
select pg_temp.expect((select count(*) from public.content_items) = 0, 'unpublished content is hidden');
reset role;

-- Admin-only functions
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
do $$ begin
  begin
    perform public.admin_stats();
    raise exception 'RLS TEST FAILED: learner called admin_stats';
  exception when others then
    if sqlerrm like 'RLS TEST FAILED%' then raise; end if;
    raise notice 'ok: admin_stats is admin-only';
  end;
end $$;
reset role;

-- Push subscriptions are private
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
select public.save_push_subscription('https://push.example/a', '{"p256dh":"x","auth":"y"}');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
set role authenticated;
select pg_temp.expect((select count(*) from public.push_subscriptions) = 0, 'cannot read another learner''s push subscription');
reset role;

-- Account deletion: anon is refused; a learner deletes only themselves, and their rows go too
do $$ begin
  perform pg_temp.as_user('');
  set local role anon;
  begin
    perform public.delete_my_account();
    raise exception 'RLS TEST FAILED: anon could call delete_my_account';
  exception when insufficient_privilege then raise notice 'ok: anon cannot call delete_my_account';
  end;
end $$;
reset role;
insert into auth.users (id, raw_user_meta_data) values ('00000000-0000-0000-0000-00000000000d', '{"user_name":"dave"}');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000d');
set role authenticated;
insert into public.progress (user_id, item_key) values ('00000000-0000-0000-0000-00000000000d', 'a:os/paging');
select public.delete_my_account();
reset role;
select pg_temp.expect(not exists (select 1 from auth.users where id = '00000000-0000-0000-0000-00000000000d'), 'learner can delete their own account');
select pg_temp.expect(not exists (select 1 from public.progress where user_id = '00000000-0000-0000-0000-00000000000d'), 'deleting an account removes its progress');
select pg_temp.expect(exists (select 1 from auth.users where id = '00000000-0000-0000-0000-00000000000a'), 'deleting one account leaves other accounts alone');

-- Every table in public has row level security on
select pg_temp.expect(not exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity), 'row level security is on for every table');
\echo ALL RLS TESTS PASSED
