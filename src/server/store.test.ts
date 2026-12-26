import { PGlite } from "@electric-sql/pglite";
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

import { addDays, toISO, today } from "~/lib/demo";

import { addItem, clearItems, listItems, openWorkspace, respond, type Query } from "./store";

async function fresh(): Promise<Query> {
  const db = new PGlite();
  await db.exec(readFileSync("db/migrations/0001_init.sql", "utf8"));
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
