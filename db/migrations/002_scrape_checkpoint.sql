-- SCRAPE CHECKPOINT TABLE
-- Single row: tracks where to resume when SerpAPI credits run out
create table scrape_checkpoint (
  id text primary key default 'default',
  phase text not null,
  entity_index integer not null,
  updated_at timestamptz default now()
);

-- ROW LEVEL SECURITY
alter table scrape_checkpoint enable row level security;
create policy "Service role can manage scrape checkpoint" on scrape_checkpoint for all using (auth.role() = 'service_role');
