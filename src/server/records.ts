/** Database access for the four tools. Every statement is scoped to one workspace and kind. */
import { fromISO, toISO } from "~/lib/demo";
import { SETTLED, TOOLS, type Entry, type Kind, type NewEntry } from "~/lib/records";

import { isRepeat, nextDue } from "~/lib/repeat";

import type { Query } from "./store";

export const MAX_RECORDS = 20000;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const SA = "at time zone 'Africa/Johannesburg'";

export const isKind = (kind: unknown): kind is Kind => typeof kind === "string" && Object.hasOwn(TOOLS, kind);

export async function listRecords(q: Query, ws: string, kind: Kind): Promise<Entry[]> {
  return (await q(
    `select id, title, detail, person, amount::text as amount, to_char(due_date, 'YYYY-MM-DD') as due,
       to_char(done_at ${SA}, 'YYYY-MM-DD') as done, repeat
     from records where workspace_id = $1 and kind = $2 order by (done_at is not null), due_date, created_at`,
    [ws, kind]
  )) as Entry[];
}

export async function addRecord(q: Query, ws: string, kind: Kind, input: NewEntry): Promise<void> {
  const tool = TOOLS[kind];
  const text = (value: unknown) => String(value ?? "").trim();
  const title = text(input.title);
  const detail = tool.detail ? text(input.detail) : "";
  const person = tool.person ? text(input.person) : "";
  const amount = tool.amount ? text(input.amount).replace(",", ".") : "";
  if (title.length < 2 || title.length > 80) throw new Error("Use a name of 2 to 80 characters.");
  // A task may name a teammate by email address, which can be longer than a name.
  if (person.length > (kind === "task" ? 200 : 60)) throw new Error("That name is too long.");
  if (tool.detail && !tool.detail.options.includes(detail)) throw new Error("Pick a type.");
  if (amount ? !/^\d{1,9}(\.\d{1,2})?$/.test(amount) : tool.amount?.required)
    throw new Error("Enter an amount such as 1500 or 1500.50.");
  const due = fromISO(String(input.due));
  if (!due || toISO(due) !== input.due) throw new Error("Pick a date.");
  if (Math.abs(due.getFullYear() - new Date().getFullYear()) > 5)
    throw new Error("Pick a date within five years.");
  const [count] = await q("select count(*)::int as n from records where workspace_id = $1", [ws]);
  if (Number(count.n) >= MAX_RECORDS) throw new Error("This workspace is full.");
  const settled = kind === "money" && SETTLED.includes(detail);
  // Money that is already settled is a record of the past, so it never comes round again.
  const repeat = !settled && isRepeat(input.repeat) ? input.repeat : "";
  await q(
    `insert into records (id, workspace_id, kind, title, detail, person, amount, due_date, done_at, repeat, repeat_day)
     values ($1, $2, $3, $4, $5, $6, $7, $8::date,
       case when $9::boolean then ($8::date + time '12:00') ${SA} end, $10, $11)`,
    [crypto.randomUUID(), ws, kind, title, detail, person, amount || null, input.due, settled, repeat, due.getDate()]
  );
}

export async function finishRecord(q: Query, ws: string, kind: Kind, id: string): Promise<void> {
  if (!UUID.test(id)) throw new Error("Unknown item.");
  // Only the change from open to done makes the next one, so two taps cannot make two.
  const [was] = await q(
    `update records set done_at = now() where id = $1 and workspace_id = $2 and kind = $3 and done_at is null
     returning to_char(due_date, 'YYYY-MM-DD') as due, repeat, repeat_day`,
    [id, ws, kind]
  );
  if (!was?.repeat) return;
  await q(
    `insert into records (id, workspace_id, kind, title, detail, person, amount, due_date, repeat, repeat_day)
     select $2, workspace_id, kind, title, detail, person, amount, $3::date, repeat, repeat_day
     from records where id = $1`,
    [id, crypto.randomUUID(), nextDue(String(was.due), String(was.repeat), Number(was.repeat_day))]
  );
}

export async function deleteRecord(q: Query, ws: string, kind: Kind, id: string): Promise<void> {
  if (!UUID.test(id)) throw new Error("Unknown item.");
  await q("delete from records where id = $1 and workspace_id = $2 and kind = $3", [id, ws, kind]);
}
