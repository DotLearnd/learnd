-- Table access for the website's roles. Newer Supabase projects no longer give anon and
-- authenticated access to new tables by default, so LearnD grants exactly what it needs.
-- Row level security policies still decide which rows each person can see or change.
grant usage on schema public to anon, authenticated, service_role;

-- Signed-in learners: their own rows, as the policies allow.
grant select, insert, update, delete on
  public.profiles, public.progress, public.activity, public.comments, public.experiences,
  public.reports, public.content_items, public.push_subscriptions
  to authenticated;

-- Visitors: read what the policies make public (public progress, posts, published content).
grant select on public.progress, public.activity, public.comments, public.experiences, public.content_items to anon;

-- Server-side jobs (Edge Functions) use the service role.
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
