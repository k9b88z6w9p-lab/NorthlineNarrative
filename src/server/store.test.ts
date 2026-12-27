import { PGlite } from "@electric-sql/pglite";
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

import { addDays, toISO, today } from "~/lib/demo";

import { recordTerms, setReminderConsent, accountWorkspace, endSession, paidUntil, userFromToken } from "./account";
import { dueReminders, markSent } from "./reminders";
import { addItem, clearItems, listItems, openWorkspace, respond, type Query } from "./store";

async function fresh(): Promise<Query> {
  const db = new PGlite();
  for (const name of ["0001_init.sql", "0002_accounts.sql", "0003_reminders.sql", "0004_consents.sql"])
    await db.exec(readFileSync(`db/migrations/${name}`, "utf8"));
  await db.exec(`create schema neon_auth;
    create table neon_auth."user" (id uuid primary key, email text, banned boolean);
    create table neon_auth.session (token text, "userId" uuid, "expiresAt" timestamptz);`);
  return async (text, params = []) => (await db.query<Record<string, unknown>>(text, params)).rows;
}

test("workspaces are separate and remember changes", async () => {
  const q = await fresh();
  const a = await openWorkspace(q, undefined);
  const b = await openWorkspace(q, "not-a-uuid");
  expect(await openWorkspace(q, a)).toBe(a);

  expect(await listItems(q, a)).toHaveLength(0);
  await addItem(q, a, {
    title: "Client report",
    category: "Client",
    owner: "Lee",
    due: toISO(addDays(today(), 3)),
  });
  const mine = (await listItems(q, a)).find((r) => r.title === "Client report")!;
  expect((await listItems(q, b)).some((r) => r.id === mine.id)).toBe(false);

  await respond(q, b, mine.id, "done"); // someone else's workspace: no effect
  expect((await listItems(q, a)).find((r) => r.id === mine.id)!.response).toBeNull();
  await respond(q, a, mine.id, "done");
  await respond(q, a, mine.id, "acknowledged");
  expect((await listItems(q, a)).find((r) => r.id === mine.id)!.response).toBe("done");

  await clearItems(q, a);
  expect(await listItems(q, a)).toHaveLength(0);
});

test("bad input is rejected", async () => {
  const q = await fresh();
  const ws = await openWorkspace(q, undefined);
  const ok = { title: "Fine", category: "Tax", owner: "", due: toISO(today()) };
  for (const bad of [{ title: "x" }, { category: "Nope" }, { due: "2027-02-31" }, { due: "2000-01-01" }])
    expect(addItem(q, ws, { ...ok, ...bad })).rejects.toThrow();
});

test("accounts keep their own list and only current payments count", async () => {
  const q = await fresh();
  const id = crypto.randomUUID();
  await q(`insert into neon_auth."user" values ($1, 'a@b.co', false)`, [id]);
  await q(`insert into neon_auth.session values ('live', $1, now() + interval '1 day')`, [id]);
  await q(`insert into neon_auth.session values ('old', $1, now() - interval '1 day')`, [id]);
  expect((await userFromToken(q, "live"))?.email).toBe("a@b.co");
  expect(await userFromToken(q, "old")).toBeNull();
  expect(await userFromToken(q, "made-up")).toBeNull();

  const browser = await openWorkspace(q, undefined);
  expect(await accountWorkspace(q, id, browser)).toBe(browser); // first sign-in keeps the list
  expect(await accountWorkspace(q, id, undefined)).toBe(browser); // and on another device
  expect(await openWorkspace(q, browser)).not.toBe(browser); // the cookie alone no longer opens it
  expect(await accountWorkspace(q, crypto.randomUUID(), browser)).not.toBe(browser);

  expect(await paidUntil(q, id)).toBeNull();
  const day = "(now() at time zone 'Africa/Johannesburg')::date";
  await q(`insert into subscriptions (user_id, paid_until) values ($1, ${day} - 5)`, [id]);
  expect(await paidUntil(q, id)).toBeNull(); // grace has run out
  await q(`update subscriptions set paid_until = ${day} - 4 where user_id = $1`, [id]);
  expect(await paidUntil(q, id)).not.toBeNull(); // last day of grace
  await q("update subscriptions set paid_until = current_date + 30 where user_id = $1", [id]);
  expect(await paidUntil(q, id)).not.toBeNull();

  await endSession(q, "live");
  expect(await userFromToken(q, "live")).toBeNull();
});

test("reminders go once a day, to paying accounts, about open items on reminder days", async () => {
  const q = await fresh();
  const id = crypto.randomUUID();
  await q(`insert into neon_auth."user" values ($1, 'a@b.co', false)`, [id]);
  const ws = await accountWorkspace(q, id, undefined);
  const day = "(now() at time zone 'Africa/Johannesburg')::date";
  for (const [title, days] of [["Tomorrow", 1], ["Far off", 20]] as const)
    await q(
      `insert into obligations (id, workspace_id, title, category, owner, due_date)
       values ($1, $2, $3, 'Tax', 'Lee', ${day} + ${days})`,
      [crypto.randomUUID(), ws, title]
    );
  expect(await dueReminders(q)).toHaveLength(0); // not paying
  await q(`insert into subscriptions (user_id, paid_until) values ($1, ${day} + 10)`, [id]);
  expect(await dueReminders(q)).toHaveLength(0); // paying, but has not asked for emails
  await recordTerms(q, id, true);
  await setReminderConsent(q, id, true);
  const [mail] = await dueReminders(q);
  expect(mail.to).toBe("a@b.co");
  expect(mail.subject).toBe("Tomorrow is due tomorrow");
  expect(mail.body).not.toContain("Far off");
  await markSent(q, [mail.userId]);
  expect(await dueReminders(q)).toHaveLength(0);
});
