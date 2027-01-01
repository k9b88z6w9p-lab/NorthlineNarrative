/** All database access. Every statement is scoped to one workspace. */
import { CATEGORIES, daysUntil, fromISO, toISO } from "~/lib/demo";
import type { Response } from "~/lib/engine";
import { isRepeat, nextDue } from "~/lib/repeat";

export type Query = (text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>;

export type Row = {
  id: string;
  title: string;
  party: string;
  category: string;
  owner: string;
  due: string;
  detail: string;
  amount: string | null;
  reference: string | null;
  response: Response | null;
  assignee: string | null;
  repeat?: string;
};

export type NewItem = { title: string; category: string; owner: string; due: string; assignee?: string; repeat?: string };

export const MAX_ITEMS = 20000;
export const MAX_DAYS_AHEAD = 366;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Returns the caller's workspace, creating a fresh, empty one if the id is unknown. */
export async function openWorkspace(q: Query, id: string | undefined): Promise<string> {
  if (id && UUID.test(id)) {
    const found = await q("select 1 from workspaces where id = $1 and user_id is null", [id]);
    if (found.length) return id;
  }
  const fresh = crypto.randomUUID();
  await q("insert into workspaces (id) values ($1)", [fresh]);
  return fresh;
}

/** The one list of a single-user local copy, so it follows the folder to any computer or browser. */
export async function localWorkspaceId(q: Query): Promise<string | undefined> {
  const [row] = await q(
    `select w.id from workspaces w left join obligations o on o.workspace_id = w.id
     where w.user_id is null
     group by w.id order by max(o.created_at) desc nulls last, w.created_at limit 1`
  );
  return row?.id as string | undefined;
}

export async function listItems(q: Query, ws: string): Promise<Row[]> {
  return (await q(
    `select id, title, party, category, owner, to_char(due_date, 'YYYY-MM-DD') as due,
       detail, amount, reference, assignee_id::text as assignee, repeat,
       case when done_at is not null then 'done'
            when acknowledged_at is not null then 'acknowledged' end as response
     from obligations where workspace_id = $1 order by due_date, created_at`,
    [ws]
  )) as Row[];
}

export async function addItem(q: Query, ws: string, input: NewItem): Promise<string> {
  const title = String(input.title ?? "").trim();
  const owner = String(input.owner ?? "").trim() || "Unassigned";
  if (title.length < 3 || title.length > 80) throw new Error("Use a name of 3 to 80 characters.");
  if (owner.length > 60) throw new Error("Use an owner name of up to 60 characters.");
  if (!(CATEGORIES as readonly string[]).includes(input.category))
    throw new Error("Pick a stream.");
  const due = fromISO(String(input.due));
  // The round trip rejects impossible dates such as 31 February.
  if (!due || toISO(due) !== input.due) throw new Error("Pick a due date.");
  const days = daysUntil(due);
  if (days < 0 || days > MAX_DAYS_AHEAD) throw new Error("Pick a date within the next year.");
  const [count] = await q("select count(*)::int as n from obligations where workspace_id = $1", [ws]);
  if (Number(count.n) >= MAX_ITEMS) throw new Error("This workspace is full.");
  const id = crypto.randomUUID();
  await q(
    `insert into obligations (id, workspace_id, title, category, owner, due_date, repeat, repeat_day)
     values ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [id, ws, title, input.category, owner, input.due, isRepeat(input.repeat) ? input.repeat : "", due.getDate()]
  );
  return id;
}

export async function respond(q: Query, ws: string, id: string, response: Response): Promise<void> {
  if (!UUID.test(id)) throw new Error("Unknown item.");
  if (response === "done") {
    const [was] = await q(
      `update obligations set done_at = now() where id = $1 and workspace_id = $2 and done_at is null
       returning to_char(due_date, 'YYYY-MM-DD') as due, repeat, repeat_day`,
      [id, ws]
    );
    if (was?.repeat)
      await q(
        `insert into obligations (id, workspace_id, title, party, category, owner, due_date, detail, amount,
           reference, assignee_id, assignee_notified_at, repeat, repeat_day)
         select $2, workspace_id, title, party, category, owner, $3::date, detail, amount,
           reference, assignee_id, assignee_notified_at, repeat, repeat_day
         from obligations where id = $1`,
        [id, crypto.randomUUID(), nextDue(String(was.due), String(was.repeat), Number(was.repeat_day))]
      );
  } else if (response === "acknowledged") {
    await q(
      `update obligations set acknowledged_at = coalesce(acknowledged_at, now())
       where id = $1 and workspace_id = $2 and done_at is null and owner <> 'Unassigned'`,
      [id, ws]
    );
  } else {
    throw new Error("Unknown response.");
  }
}

export async function clearItems(q: Query, ws: string): Promise<void> {
  await q("delete from obligations where workspace_id = $1", [ws]);
}
