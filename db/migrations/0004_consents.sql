-- What each account agreed to, and when.
create table consents (
  user_id uuid primary key,
  terms_version text,
  terms_accepted_at timestamptz,
  email_reminders boolean not null default false,
  updated_at timestamptz not null default now()
);
