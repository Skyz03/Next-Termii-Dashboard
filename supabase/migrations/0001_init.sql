-- Termi Officer Dashboard MVP: initial schema.
-- All data is fake. Writes go through the service role on the server;
-- the browser (anon key) only reads, which is what Realtime needs.

create extension if not exists pgcrypto;

-- Enums ----------------------------------------------------------------------
create type request_category as enum ('pest', 'seed', 'advice', 'other');
create type request_urgency  as enum ('low', 'medium', 'high');
create type request_status   as enum ('new', 'ai_drafted', 'approved', 'sent');

-- Tables ---------------------------------------------------------------------
create table regions (
  id   uuid primary key default gen_random_uuid(),
  name text not null unique,
  lat  double precision not null,
  lng  double precision not null
);

create table officers (
  id        uuid primary key default gen_random_uuid(),
  name      text not null,
  region_id uuid not null references regions (id) on delete cascade
);

create table farmers (
  id        uuid primary key default gen_random_uuid(),
  name      text not null,
  phone     text not null,
  region_id uuid not null references regions (id) on delete cascade,
  language  text not null -- ISO 639-1: en, sw, ha, fr
);

create table requests (
  id           uuid primary key default gen_random_uuid(),
  farmer_id    uuid not null references farmers (id) on delete cascade,
  region_id    uuid not null references regions (id) on delete cascade,
  raw_text     text not null,
  language     text,
  category     request_category,
  urgency      request_urgency,
  summary_en   text,
  draft_reply  text,
  -- Not in the original brief's data model, but needed to persist the
  -- "needs review" flag (confidence < 0.6) produced by AI triage.
  confidence   real check (confidence between 0 and 1),
  needs_review boolean not null default false,
  status       request_status not null default 'new',
  created_at   timestamptz not null default now(),
  approved_at  timestamptz,
  approved_by  uuid references officers (id) on delete set null
);

create index requests_region_status_idx on requests (region_id, status);
create index requests_created_at_idx on requests (created_at);

create table campaign_messages (
  id              uuid primary key default gen_random_uuid(),
  region_id       uuid not null references regions (id) on delete cascade,
  body            text not null,
  sent_count      integer not null default 0,
  delivered_count integer not null default 0,
  failed_count    integer not null default 0,
  sent_at         timestamptz not null default now()
);

-- Row level security: public read-only (demo), no anon writes ---------------
alter table regions           enable row level security;
alter table officers          enable row level security;
alter table farmers           enable row level security;
alter table requests          enable row level security;
alter table campaign_messages enable row level security;

create policy "demo read" on regions           for select using (true);
create policy "demo read" on officers          for select using (true);
create policy "demo read" on farmers           for select using (true);
create policy "demo read" on requests          for select using (true);
create policy "demo read" on campaign_messages for select using (true);

-- Realtime: push request inserts/updates to the After screen -----------------
alter publication supabase_realtime add table requests;
