-- A business owner can send an obligation to one of their staff.
alter table obligations add column assignee_id uuid;
alter table obligations add column assignee_notified_at timestamptz;
