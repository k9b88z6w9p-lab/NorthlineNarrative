-- Fleet, staff documents, money and team tasks. One list per workspace and kind.
create table records (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  kind text not null check (kind in ('fleet', 'staffdoc', 'money', 'task')),
  title text not null,
  detail text not null default '',
  person text not null default '',
  amount numeric(12, 2),
  due_date date not null,
  done_at timestamptz,
  created_at timestamptz not null default now()
);
create index records_list on records (workspace_id, kind, due_date);
