-- Allow the app's anonymous Supabase client to read the three quote sources.
alter table public.quotes enable row level security;
alter table public.fresh_quotes enable row level security;
alter table public.posted_quotes enable row level security;

drop policy if exists "Anonymous users can view quotes" on public.quotes;
create policy "Anonymous users can view quotes"
  on public.quotes for select
  to anon
  using (true);

drop policy if exists "Anonymous users can manage quotes" on public.quotes;
create policy "Anonymous users can manage quotes"
  on public.quotes for all
  to anon
  using (true)
  with check (true);

drop policy if exists "Anonymous users can view fresh quotes" on public.fresh_quotes;
create policy "Anonymous users can view fresh quotes"
  on public.fresh_quotes for select
  to anon
  using (true);

drop policy if exists "Anonymous users can manage fresh quotes" on public.fresh_quotes;
create policy "Anonymous users can manage fresh quotes"
  on public.fresh_quotes for all
  to anon
  using (true)
  with check (true);

drop policy if exists "Anonymous users can view posted quotes" on public.posted_quotes;
create policy "Anonymous users can view posted quotes"
  on public.posted_quotes for select
  to anon
  using (true);

drop policy if exists "Anonymous users can manage posted quotes" on public.posted_quotes;
create policy "Anonymous users can manage posted quotes"
  on public.posted_quotes for all
  to anon
  using (true)
  with check (true);
