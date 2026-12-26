-- Returns the next quote to publish (newest pending quote).
-- SECURITY INVOKER so the caller's RLS policies apply.
create or replace function public.get_next_pending_quote()
returns setof public.quotes
language sql
stable
security invoker
set search_path = ''
as $$
  select q.*
  from public.quotes q
  where q.status = 'pending'
  order by q.created_at desc, q.id
  limit 1;
$$;

revoke all on function public.get_next_pending_quote() from public;
grant execute on function public.get_next_pending_quote() to anon, authenticated, service_role;

comment on function public.get_next_pending_quote() is
  'Returns the newest quote with status = pending, or no rows when none are pending.';
