-- Due dates that come round again. repeat_day keeps "the 31st" from drifting after a short month.
alter table records add column repeat text not null default '' check (repeat in ('', 'weekly', 'monthly', 'yearly'));
alter table records add column repeat_day smallint;
alter table obligations add column repeat text not null default '' check (repeat in ('', 'weekly', 'monthly', 'yearly'));
alter table obligations add column repeat_day smallint;
