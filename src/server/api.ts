import { createServerFn } from "@tanstack/react-start";
import { deleteCookie, getCookie, setCookie } from "@tanstack/react-start/server";

import type { Response } from "~/lib/engine";

import {
  accountWorkspace,
  endSession,
  paidUntil,
  recordTerms,
  setReminderConsent,
  userFromToken,
  wantsReminders,
} from "./account";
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
  type Row,
} from "./store";

const COOKIE = "cadence_ws";
const SESSION = "nn_session";

export type Account = {
  email: string | null;
  paidUntil: string | null;
  /** False only when the paywall is on and this visitor has not paid. */
  canEdit: boolean;
  signInAvailable: boolean;
  emailReminders: boolean;
  reminderConsent: boolean;
};
export type State = { rows: Row[]; account: Account };

const cookie = (maxAge: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge,
});

/** Runs one action in the caller's own list and returns what the screen needs. */
async function inWorkspace(
  action?: (q: Query, ws: string) => Promise<void>,
  { paid = false, token = getCookie(SESSION) } = {}
): Promise<State> {
  const q = await database();
  const user = await userFromToken(q, token);
  const until = user ? await paidUntil(q, user.id) : null;
  // Set PAYWALL=on once customers have a way to pay.
  const canEdit = process.env.PAYWALL !== "on" || until !== null;
  let ws: string;
  if (user) {
    ws = await accountWorkspace(q, user.id, getCookie(COOKIE));
  } else {
    // Only the dev server, which listens on this computer alone, shares one list without a cookie.
    const local = import.meta.env.DEV && !process.env.DATABASE_URL;
    ws = await openWorkspace(q, local ? await localWorkspaceId(q) : getCookie(COOKIE));
    setCookie(COOKIE, ws, cookie(60 * 60 * 24 * 365));
  }
  if (action) {
    if (paid && !canEdit) throw new Error("A subscription is needed to make changes.");
    await action(q, ws);
  }
  return {
    rows: await listItems(q, ws),
    account: {
      email: user?.email ?? null,
      paidUntil: until,
      canEdit,
      signInAvailable: Boolean(process.env.NEON_AUTH_URL),
      emailReminders: process.env.EMAIL_REMINDERS === "on",
      reminderConsent: user ? await wantsReminders(q, user.id) : false,
    },
  };
}

export const getState = createServerFn({ method: "POST" }).handler(() => inWorkspace());

export const createItem = createServerFn({ method: "POST" })
  .inputValidator((input: NewItem) => input)
  .handler(({ data }) => inWorkspace((q, ws) => addItem(q, ws, data), { paid: true }));

export const respondToItem = createServerFn({ method: "POST" })
  .inputValidator((input: { id: string; response: Response }) => input)
  .handler(({ data }) =>
    inWorkspace((q, ws) => respond(q, ws, data.id, data.response), { paid: true })
  );

export const clearAll = createServerFn({ method: "POST" }).handler(() => inWorkspace(clearItems));

type Credentials = {
  mode: "signin" | "signup";
  email: string;
  password: string;
  acceptTerms?: boolean;
  reminders?: boolean;
};

/** Returns the new state, or a message to show under the form. */
export const authenticate = createServerFn({ method: "POST" })
  .inputValidator((input: Credentials) => input)
  .handler(async ({ data }): Promise<{ state: State } | { error: string }> => {
    const base = process.env.NEON_AUTH_URL;
    if (!base) return { error: "Sign-in is not available yet." };
    const email = String(data.email ?? "").trim().toLowerCase();
    const password = String(data.password ?? "");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200)
      return { error: "Enter a valid email address." };
    if (password.length < 8 || password.length > 128)
      return { error: "Use a password of at least 8 characters." };
    const signup = data.mode === "signup";
    if (signup && data.acceptTerms !== true)
      return { error: "Please accept the terms and privacy policy to create an account." };
    const reply = await fetch(`${base}/${signup ? "sign-up" : "sign-in"}/email`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        // The sign-in service only accepts requests from this address.
        origin: process.env.RENDER_EXTERNAL_URL ?? "http://localhost:3000",
      },
      body: JSON.stringify(
        signup ? { email, password, name: email.split("@")[0] } : { email, password }
      ),
    });
    const body = (await reply.json().catch(() => null)) as {
      token?: string;
      code?: string;
      message?: string;
    } | null;
    if (!reply.ok || !body?.token) {
      console.error("[auth] refused", reply.status, body?.code, body?.message);
      return {
        error:
          reply.status === 429
            ? "Too many attempts. Wait a minute and try again."
            : signup
              ? "We could not create that account. If you already have one, sign in instead."
              : "That email and password do not match.",
      };
    }
    setCookie(SESSION, body.token, cookie(60 * 60 * 24 * 7));
    if (signup) {
      const q = await database();
      const user = await userFromToken(q, body.token);
      if (user) await recordTerms(q, user.id, data.reminders === true);
    }
    return { state: await inWorkspace(undefined, { token: body.token }) };
  });

export const setReminders = createServerFn({ method: "POST" })
  .inputValidator((input: { on: boolean }) => input)
  .handler(async ({ data }) => {
    const q = await database();
    const user = await userFromToken(q, getCookie(SESSION));
    if (user) await setReminderConsent(q, user.id, data.on === true);
    return inWorkspace();
  });

export const signOut = createServerFn({ method: "POST" }).handler(async () => {
  const token = getCookie(SESSION);
  if (token) await endSession(await database(), token);
  deleteCookie(SESSION, { path: "/" });
  deleteCookie(COOKIE, { path: "/" });
});
