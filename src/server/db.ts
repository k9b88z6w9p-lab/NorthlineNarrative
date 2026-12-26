import { neon } from "@neondatabase/serverless";

import type { Query } from "./store";

let cached: Promise<Query> | undefined;

/** Server-only. Neon when DATABASE_URL is set, otherwise a local on-disk Postgres (PGlite). */
export const database = (): Promise<Query> => (cached ??= connect());

async function connect(): Promise<Query> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const sql = neon(url);
    return (text, params = []) => sql.query(text, params) as Promise<Record<string, unknown>[]>;
  }
  // A serverless host has no lasting disk, so a local database there would silently lose data.
  if (process.env.VERCEL) throw new Error("DATABASE_URL is not set.");

  const { PGlite } = await import("@electric-sql/pglite");
  const { mkdirSync, readdirSync, readFileSync } = await import("node:fs");
  mkdirSync(".data", { recursive: true });
  const local = new PGlite(".data/pg");
  await local.exec("create table if not exists _migrations (name text primary key)");
  const applied = await local.query<{ name: string }>("select name from _migrations");
  const done = new Set(applied.rows.map((r) => r.name));
  const existing = await local.query<{ t: string | null }>("select to_regclass('workspaces') t");
  if (existing.rows[0]?.t) done.add("0001_init.sql");
  for (const name of readdirSync("db/migrations").sort()) {
    if (done.has(name)) continue;
    await local.exec(readFileSync(`db/migrations/${name}`, "utf8"));
    await local.query("insert into _migrations (name) values ($1)", [name]);
  }
  return async (text, params = []) =>
    (await local.query<Record<string, unknown>>(text, params)).rows;
}
