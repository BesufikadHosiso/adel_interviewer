-- School Discovery Interview — database schema
-- Paste this whole file into Supabase -> SQL Editor -> New query -> Run.
-- Safe to run more than once.

create table if not exists interviews (
  id uuid primary key default gen_random_uuid(),
  phase int not null default 1 check (phase between 1 and 3),
  status text not null default 'active' check (status in ('active','done')),
  created_at timestamptz not null default now()
);

create table if not exists messages (
  id bigint generated always as identity primary key,
  interview_id uuid not null references interviews(id) on delete cascade,
  phase int not null check (phase between 1 and 3),
  sender text not null check (sender in ('ai','leader')),
  content text not null,
  created_at timestamptz not null default now()
);

-- Dashboard summary fields (safe to re-run).
alter table interviews add column if not exists summary text;
alter table interviews add column if not exists summary_at timestamptz;

-- Makes loading one interview's chat fast.
create index if not exists messages_interview_created_idx
  on messages (interview_id, created_at);

-- RLS on with no policies: the public gets no access.
-- Only the server's secret key (which bypasses RLS) can read or write.
alter table interviews enable row level security;
alter table messages enable row level security;

-- Verification: both rows must show rowsecurity = true.
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('interviews', 'messages')
order by tablename;
