-- One row per account per day a reminder email went out, so nobody gets two.
create table reminder_log (
  user_id uuid not null,
  sent_on date not null,
  primary key (user_id, sent_on)
);
-- Set to false for a subscriber who asks to stop the emails.
alter table subscriptions add column reminders boolean not null default true;
