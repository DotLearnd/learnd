-- ---------- account deletion ----------
-- A signed-in learner can delete their own account. Everything they own (profile, progress,
-- activity, comments, experiences, reports, push subscriptions) goes with it through the
-- "on delete cascade" foreign keys; extra articles they wrote as an admin stay, unattributed.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
