import { createServerFn } from "@tanstack/react-start";
import { getCookie, setCookie } from "@tanstack/react-start/server";

import type { Response } from "~/lib/engine";

import { database } from "./db";
import {
  addItem,
  clearItems,
  listItems,
  localWorkspaceId,
  openWorkspace,
  respond,
  type NewItem,
  type Query,
} from "./store";

const COOKIE = "cadence_ws";

/** Runs one action in the caller's own workspace and returns its items. */
async function inWorkspace(action?: (q: Query, ws: string) => Promise<void>) {
  const q = await database();
  // Only the dev server, which listens on this computer alone, shares one list without a cookie.
  const local = import.meta.env.DEV && !process.env.DATABASE_URL;
  const ws = await openWorkspace(q, local ? await localWorkspaceId(q) : getCookie(COOKIE));
  setCookie(COOKIE, ws, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  await action?.(q, ws);
  return listItems(q, ws);
}

export const getItems = createServerFn({ method: "POST" }).handler(() => inWorkspace());

export const createItem = createServerFn({ method: "POST" })
  .inputValidator((input: NewItem) => input)
  .handler(({ data }) => inWorkspace((q, ws) => addItem(q, ws, data)));

export const respondToItem = createServerFn({ method: "POST" })
  .inputValidator((input: { id: string; response: Response }) => input)
  .handler(({ data }) => inWorkspace((q, ws) => respond(q, ws, data.id, data.response)));

export const clearAll = createServerFn({ method: "POST" }).handler(() => inWorkspace(clearItems));
