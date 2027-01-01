import { PGlite } from "@electric-sql/pglite";
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

import { addDays, toISO, today } from "~/lib/demo";

import { recordTerms, setReminderConsent, accountWorkspace, endSession, paidUntil, userFromToken } from "./account";
import { dueReminders, markSent } from "./reminders";
import { joinTeam, removeMember, startTrial, teamCode, teamMembers, teamOwner, trial } from "./team";
import { addRecord, deleteRecord, finishRecord, listRecords } from "./records";
import { PLANS } from "~/lib/plans";
import { moneyTotals, MONEY_TYPES, rand, toCsv } from "~/lib/records";
import { addItem, clearItems, listItems, openWorkspace, respond, type Query } from "./store";

async function fresh(): Promise<Query> {
  const db = new PGlite();
  for (const name of ["0001_init.sql", "0002_accounts.sql", "0003_reminders.sql", "0004_consents.sql", "0005_teams_trials.sql", "0006_records.sql", "0007_assign.sql", "0008_repeat.sql", "0009_plans.sql"])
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

test("one free trial, and staff share a paid business list", async () => {
  const q = await fresh();
  const day = "(now() at time zone 'Africa/Johannesburg')::date";
  const person = async (email: string) => {
    const id = crypto.randomUUID();
    await q(`insert into neon_auth."user" values ($1, $2, false)`, [id, email]);
    return id;
  };

  const solo = await person("solo@b.co");
  await startTrial(q, solo);
  expect((await trial(q, solo))!.active).toBe(true);
  expect(await q(`select 1 from trials where ends_on = ${day} + 3`)).toHaveLength(1);
  await q(`update trials set ends_on = ${day} - 1 where user_id = $1`, [solo]);
  await startTrial(q, solo); // no second go
  expect((await trial(q, solo))!.active).toBe(false);

  const boss = await person("boss@b.co");
  const staff = await person("staff@b.co");
  const code = await teamCode(q, boss);
  expect(await teamCode(q, boss)).toBe(code);
  expect(await joinTeam(q, staff, code)).toContain("not active");
  await q(`insert into subscriptions (user_id, paid_until, plan) values ($1, ${day} + 10, 'personal')`, [boss]);
  expect(await joinTeam(q, staff, code)).toContain("not active"); // personal plans have no team
  await q("update subscriptions set plan = 'business' where user_id = $1", [boss]);
  expect(await joinTeam(q, staff, "WRONG")).toContain("not recognised");
  expect(await joinTeam(q, boss, code)).toContain("own");
  expect(await joinTeam(q, staff, ` ${code.toLowerCase()} `)).toBeNull();
  expect((await teamOwner(q, staff))!.id).toBe(boss);

  const ws = await accountWorkspace(q, boss, undefined);
  await addItem(q, ws, { title: "Shared task", category: "Tax", owner: "", due: toISO(addDays(today(), 1)) });
  await recordTerms(q, staff, true);
  // Staff only hear about what was sent to them; the owner hears about the rest.
  await recordTerms(q, boss, true);
  expect((await dueReminders(q)).map((m) => m.to)).toEqual(["boss@b.co"]);

  // Fill the team to two short of full, then join the last seat the normal way.
  await q(
    `with made as (insert into neon_auth."user" select gen_random_uuid(), 'x' || g || '@b.co', false
       from generate_series(1, ${PLANS.business.size - 3}) g returning id)
     insert into team_members (member_id, owner_id) select id, '${boss}' from made`
  );
  expect(await joinTeam(q, await person("last@b.co"), code)).toBeNull();
  expect(await joinTeam(q, await person("extra@b.co"), code)).toContain("already has");
  expect(await teamMembers(q, boss)).toHaveLength(PLANS.business.size - 1);

  expect(await teamCode(q, boss, true)).not.toBe(code);
  await removeMember(q, boss, staff);
  expect(await teamOwner(q, staff)).toBeNull();
  expect((await dueReminders(q)).map((m) => m.to)).toEqual(["boss@b.co"]);
});

test("the other tools keep to their own list, add money up and remind the right people", async () => {
  const q = await fresh();
  const person = async (email: string) => {
    const id = crypto.randomUUID();
    await q(`insert into neon_auth."user" values ($1, $2, false)`, [id, email]);
    await recordTerms(q, id, true);
    return id;
  };
  const boss = await person("boss@b.co");
  const staff = await person("staff@b.co");
  await q(`insert into subscriptions (user_id, paid_until, plan) values ($1, current_date + 30, 'business')`, [boss]);
  expect(await joinTeam(q, staff, await teamCode(q, boss))).toBeNull();
  const ws = await accountWorkspace(q, boss, undefined);
  const other = await openWorkspace(q, undefined);
  const soon = toISO(addDays(today(), 1));
  const blank = { title: "Acme", detail: "", person: "", amount: "", due: soon };
  const [invoice, bill, income] = MONEY_TYPES;

  await addRecord(q, ws, "money", { ...blank, detail: invoice, amount: "0.10" });
  await addRecord(q, ws, "money", { ...blank, detail: invoice, amount: "0,20" });
  await addRecord(q, ws, "money", { ...blank, detail: bill, amount: "1000" });
  await addRecord(q, ws, "money", { ...blank, detail: income, amount: "50", due: toISO(today()) });
  await addRecord(q, ws, "fleet", { ...blank, title: "NV 123", detail: "Roadworthy" });
  for (const bad of [{ detail: invoice, amount: "" }, { detail: invoice, amount: "-5" }, { detail: "Gift", amount: "5" }])
    expect(addRecord(q, ws, "money", { ...blank, ...bad })).rejects.toThrow();

  const month = toISO(today()).slice(0, 7);
  let rows = await listRecords(q, ws, "money");
  expect(moneyTotals(rows, month)).toMatchObject({ toCollect: 30, toPay: 100000, received: 5000 });
  const owed = rows.find((r) => r.detail === bill)!;
  await finishRecord(q, other, "money", owed.id); // someone else's list: no effect
  await deleteRecord(q, other, "money", owed.id);
  expect(await listRecords(q, ws, "money")).toHaveLength(4);
  await finishRecord(q, ws, "money", owed.id);
  rows = await listRecords(q, ws, "money");
  expect(moneyTotals(rows, month)).toMatchObject({ toPay: 0, spent: 100000, net: -95000 });
  expect(await listRecords(q, ws, "task")).toHaveLength(0);
  expect(rand(-123456789)).toBe("-R1 234 567.89");
  expect(toCsv("task", [{ ...blank, title: '=HYPERLINK("x")', id: "1", amount: null, done: null }])).toContain(`"'=HYPERLINK(""x"")"`);

  await addRecord(q, ws, "task", { ...blank, title: "Open shop", person: "Staff@b.co", due: toISO(today()) });
  await addRecord(q, ws, "task", { ...blank, title: "Bank the cash", person: "boss@b.co", due: toISO(today()) });

  const mail = await dueReminders(q);
  const bodyFor = (email: string) => mail.find((m) => m.to === email)!.body;
  expect(bodyFor("boss@b.co")).toContain("Acme");
  expect(bodyFor("boss@b.co")).toContain("NV 123 (Roadworthy)");
  expect(bodyFor("boss@b.co")).toContain("Bank the cash");
  expect(bodyFor("boss@b.co")).not.toContain("Open shop"); // sent to staff, not overdue
  // Each person gets only their own.
  const staffMail = mail.find((m) => m.to === "staff@b.co")!;
  expect(staffMail.subject).toBe("Your tasks today: 1");
  expect(staffMail.body).toContain("Open shop");
  for (const other of ["Bank the cash", "NV 123", "Acme"]) expect(staffMail.body).not.toContain(other);
});

test("a repeating date comes back once when marked done", async () => {
  const q = await fresh();
  const ws = await openWorkspace(q, undefined);
  await addRecord(q, ws, "fleet", {
    title: "CA 123", detail: "Licence disc", person: "Sam", amount: "", due: "2027-01-31", repeat: "monthly",
  });
  const [first] = await listRecords(q, ws, "fleet");
  await finishRecord(q, ws, "fleet", first.id);
  await finishRecord(q, ws, "fleet", first.id);
  const rows = await listRecords(q, ws, "fleet");
  expect(rows.map((r) => [r.due, Boolean(r.done), r.repeat])).toEqual([
    ["2027-02-28", false, "monthly"],
    ["2027-01-31", true, "monthly"],
  ]);
});
