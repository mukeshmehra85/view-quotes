-- Normalize existing quote statuses to the pending default.
update public.quotes
set payload = payload || jsonb_build_object('status', 'pending')
where payload->>'status' is null
   or btrim(payload->>'status') = '';

alter table public.quotes enable row level security;

-- Published quotes are public. Pending and published quotes are readable by authenticated users.
drop policy if exists "Public can view quotes" on public.quotes;
drop policy if exists "Public can view published quotes" on public.quotes;
create policy "Public can view published quotes"
  on public.quotes
  for select
  to anon
  using (payload->>'status' = 'published');

drop policy if exists "Authenticated users can view quotes" on public.quotes;
create policy "Authenticated users can view quotes"
  on public.quotes
  for select
  to authenticated
  using (true);

drop policy if exists "Authenticated users can insert quotes" on public.quotes;
create policy "Authenticated users can insert quotes"
  on public.quotes
  for insert
  to authenticated
  with check (true);

drop policy if exists "Authenticated users can update quotes" on public.quotes;
create policy "Authenticated users can update quotes"
  on public.quotes
  for update
  to authenticated
  using (true)
  with check (true);

revoke all on table public.quotes from anon;
grant select on table public.quotes to anon;

revoke insert, update, delete on table public.quotes from anon;
grant select, insert, update on table public.quotes to authenticated;
revoke delete on table public.quotes from authenticated;
