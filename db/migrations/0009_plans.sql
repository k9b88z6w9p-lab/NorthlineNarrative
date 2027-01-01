-- Three business sizes. 'business' is the smallest, so existing rows keep working.
alter table subscriptions drop constraint if exists subscriptions_plan_check;
alter table subscriptions add constraint subscriptions_plan_check
  check (plan in ('personal', 'business', 'business500', 'business1000'));
