-- A list can belong to a signed-in account. Lists made without signing in keep user_id null.
alter table workspaces add column user_id uuid unique;

-- One row per paying account. Access lasts up to and including paid_until.
create table subscriptions (
  user_id uuid primary key,
  paid_until date not null,
  updated_at timestamptz not null default now()
);
