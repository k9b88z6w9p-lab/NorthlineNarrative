-- Two plans, a free trial, and staff sharing one business list.
alter table subscriptions add column plan text not null default 'business'
  check (plan in ('personal', 'business'));
create table trials (
  user_id uuid primary key,
  started_at timestamptz not null default now(),
  ends_on date not null
);
create table team_members (
  member_id uuid primary key,
  owner_id uuid not null,
  joined_at timestamptz not null default now()
);
create index team_members_owner on team_members (owner_id);
create table team_codes (
  owner_id uuid primary key,
  code text not null unique
);
