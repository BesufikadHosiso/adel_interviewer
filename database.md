# Database

```sql
create table interviews (
  id uuid primary key default gen_random_uuid(),
  phase int not null default 1 check (phase between 1 and 3),
  status text not null default 'active' check (status in ('active','done')),
  created_at timestamptz not null default now()
);

create table messages (
  id bigint generated always as identity primary key,
  interview_id uuid not null references interviews(id) on delete cascade,
  phase int not null check (phase between 1 and 3),
  sender text not null check (sender in ('ai','leader')),
  content text not null,
  created_at timestamptz not null default now()
);

-- RLS on with no policies: the public gets no access.
alter table interviews enable row level security;
alter table messages enable row level security;
```

The server uses the secret key, which bypasses RLS.
