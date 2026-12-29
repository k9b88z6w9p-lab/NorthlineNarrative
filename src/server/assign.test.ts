import { PGlite } from "@electric-sql/pglite";
import { expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";

import { toISO, today, addDays } from "~/lib/demo";

import { sendTo } from "./assign";
import { dueReminders, markSent } from "./reminders";
import { addItem, listItems, openWorkspace, type Query } from "./store";

const BOSS = "22222222-2222-2222-2222-222222222222";
const ANN = "33333333-3333-3333-3333-333333333333";
const BEN = "44444444-4444-4444-4444-444444444444";
const STRANGER = "55555555-5555-5555-5555-555555555555";

test("an item sent to one employee emails them and the owner, not other staff", async () => {
  const db = new PGlite();
  await db.exec(
    `create schema neon_auth; create table neon_auth."user"(id uuid primary key, email text, banned boolean)`
  );
  for (const name of readdirSync("db/migrations").sort())
    await db.exec(readFileSync(`db/migrations/${name}`, "utf8"));
  const q: Query = async (text, params = []) => (await db.query<Record<string, unknown>>(text, params)).rows;
  for (const [id, email] of [[BOSS, "boss@x.co"], [ANN, "ann@x.co"], [BEN, "ben@x.co"], [STRANGER, "s@x.co"]]) {
    await q(`insert into neon_auth."user" values ($1, $2, false)`, [id, email]);
    await q("insert into consents (user_id, email_reminders) values ($1, true)", [id]);
  }
  await q("insert into subscriptions (user_id, paid_until, plan) values ($1, current_date + 30, 'business')", [BOSS]);
  for (const id of [ANN, BEN]) await q("insert into team_members (member_id, owner_id) values ($1, $2)", [id, BOSS]);
  const ws = await openWorkspace(q, undefined);
  await q("update workspaces set user_id = $1 where id = $2", [BOSS, ws]);
  // 20 days out is not a normal reminder day, so only the "sent to you" rule can email it.
  await addItem(q, ws, { title: "Renew permit", category: "Licence", owner: "", due: toISO(addDays(today(), 20)) });
  const [item] = await listItems(q, ws);

  expect(sendTo(q, BOSS, ws, item.id, STRANGER)).rejects.toThrow("not on your team");
  await sendTo(q, BOSS, ws, item.id, ANN);
  const emails = await dueReminders(q);
  expect(emails.map((e) => e.to)).toEqual(["ann@x.co"]);
  expect(emails[0].subject).toContain("sent to you");
  await markSent(q, [ANN]);
  await q("delete from reminder_log");
  expect(await dueReminders(q)).toEqual([]);
  expect((await listItems(q, ws))[0]).toMatchObject({ assignee: ANN, owner: "ann" });
});
