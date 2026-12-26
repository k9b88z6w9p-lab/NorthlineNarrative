create table workspaces (
  id uuid primary key,
  created_at timestamptz not null default now()
);

create table obligations (
  id uuid primary key,
  workspace_id uuid not null references workspaces (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 80),
  party text not null default '',
  category text not null,
  owner text not null check (char_length(owner) between 1 and 60),
  due_date date not null,
  detail text not null default '',
  amount text,
  reference text,
  acknowledged_at timestamptz,
  done_at timestamptz,
  created_at timestamptz not null default now()
);

create index obligations_workspace_due on obligations (workspace_id, due_date);
