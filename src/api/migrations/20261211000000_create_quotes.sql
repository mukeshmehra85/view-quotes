-- Quotes table: entire quote stored as a JSONB payload (PRD Option A).
-- Payload shape:
--   {
--     "title":    string,            -- required
--     "body":     string,            -- required
--     "caption":  string,            -- required
--     "hashtags": ["..."],           -- array of strings, default []
--     "status":   "pending",         -- default "pending"
--     "url":      ""                 -- default ""
--   }

create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- GIN index for querying inside the JSON payload.
create index if not exists idx_quotes_payload on public.quotes using gin (payload);

-- Generated columns for frequent filters (status is the main one).
alter table public.quotes
  add column if not exists status text generated always as (payload ->> 'status') stored,
  add column if not exists title text generated always as (payload ->> 'title') stored;

create index if not exists idx_quotes_status on public.quotes (status);
create index if not exists idx_quotes_created_at on public.quotes (created_at desc);

-- Keep updated_at current on every update.
create or replace function public.set_quotes_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_quotes_updated_at on public.quotes;
create trigger trg_quotes_updated_at
  before update on public.quotes
  for each row execute function public.set_quotes_updated_at();

-- Row Level Security.
alter table public.quotes enable row level security;

-- Authenticated users can read all quotes.
drop policy if exists "Authenticated users can view quotes" on public.quotes;
create policy "Authenticated users can view quotes"
  on public.quotes for select
  to authenticated
  using (true);

-- Authenticated users can insert quotes.
drop policy if exists "Authenticated users can insert quotes" on public.quotes;
create policy "Authenticated users can insert quotes"
  on public.quotes for insert
  to authenticated
  with check (true);

-- Authenticated users can update quotes.
drop policy if exists "Authenticated users can update quotes" on public.quotes;
create policy "Authenticated users can update quotes"
  on public.quotes for update
  to authenticated
  using (true)
  with check (true);

-- Authenticated users can delete quotes (hard delete).
drop policy if exists "Authenticated users can delete quotes" on public.quotes;
create policy "Authenticated users can delete quotes"
  on public.quotes for delete
  to authenticated
  using (true);
