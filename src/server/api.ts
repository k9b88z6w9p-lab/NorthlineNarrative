import { createServerFn } from "@tanstack/react-start";
import { deleteCookie, getCookie, getRequestHeader, setCookie } from "@tanstack/react-start/server";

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
import { isTeamPlan, type Plan } from "~/lib/plans";
import {
  joinTeam,
  paidPlan,
  removeMember,
  startTrial,
  teamCode,
  teamMembers,
  teamOwner,
  trial,
} from "./team";
import { sendTo } from "./assign";
import { database } from "./db";
import { listRecords } from "./records";
import { allow } from "./limit";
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
  plan: Plan | null;
  trial: { until: string; active: boolean } | null;
  trialsOffered: boolean;
  /** Set for a business owner: the code staff use, and who has joined. */
  team: { code: string; members: { id: string; email: string }[] } | null;
  /** Set for staff: whose list this is. */
  memberOf: string | null;
};
export type State = { rows: (Row & { forMe: boolean })[]; account: Account };

/** The visitor's address as the host reports it. */
const address = () =>
  getRequestHeader("cf-connecting-ip") ?? getRequestHeader("x-forwarded-for")?.split(",")[0].trim() ?? "local";
const TOO_MANY = "Too many attempts. Wait 15 minutes and try again.";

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
  const owner = user ? await teamOwner(q, user.id) : null;
  // Staff are covered by the business owner's subscription.
  const payer = owner?.id ?? user?.id;
  const until = payer ? await paidUntil(q, payer) : null;
  const plan = payer ? await paidPlan(q, payer) : null;
  const free = user && !owner ? await trial(q, user.id) : null;
  // Set PAYWALL=on once customers have a way to pay.
  const canEdit = process.env.PAYWALL !== "on" || until !== null || free?.active === true;
  let ws: string;
  if (user) {
    ws = await accountWorkspace(q, payer!, owner ? undefined : getCookie(COOKIE));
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
    rows: (await listItems(q, ws)).map((r) => ({ ...r, forMe: r.assignee !== null && r.assignee === user?.id })),
    account: {
      email: user?.email ?? null,
      paidUntil: until,
      canEdit,
      signInAvailable: Boolean(process.env.NEON_AUTH_URL),
      emailReminders: process.env.EMAIL_REMINDERS === "on",
      reminderConsent: user ? await wantsReminders(q, user.id) : false,
      plan,
      trial: free,
      // People who have subscribed before do not get a trial.
      trialsOffered:
        process.env.PAYWALL === "on" &&
        !(user && (await q("select 1 from subscriptions where user_id = $1", [user.id])).length),
      team:
        user && !owner && isTeamPlan(plan)
          ? { code: await teamCode(q, user.id), members: await teamMembers(q, user.id) }
          : null,
      memberOf: owner?.email ?? null,
    },
  };
}

export const getState = createServerFn({ method: "POST" }).handler(() => inWorkspace());

export const createItem = createServerFn({ method: "POST" })
  .validator((input: NewItem) => input)
  .handler(async ({ data }) => {
    const sender = data.assignee ? await teamSender() : null;
    return inWorkspace(
      async (q, ws) => {
        const id = await addItem(q, ws, data);
        if (sender) await sendTo(q, sender, ws, id, data.assignee!);
      },
      { paid: true }
    );
  });

/** Only the account owner may send work to staff; staff cannot send to each other. */
async function teamSender(): Promise<string> {
  const { q, user } = await signedIn();
  if (!user || (await teamOwner(q, user.id))) throw new Error("Only the account owner can send to staff.");
  return user.id;
}

export const sendItem = createServerFn({ method: "POST" })
  .validator((input: { id: string; to: string | null }) => input)
  .handler(async ({ data }) => {
    const sender = await teamSender();
    return inWorkspace((q, ws) => sendTo(q, sender, ws, data.id, data.to), { paid: true });
  });

export const respondToItem = createServerFn({ method: "POST" })
  .validator((input: { id: string; response: Response }) => input)
  .handler(({ data }) =>
    inWorkspace((q, ws) => respond(q, ws, data.id, data.response), { paid: true })
  );

// Only the person who owns a list, and can still edit it, may wipe it.
export const clearAll = createServerFn({ method: "POST" }).handler(async () => {
  const q = await database();
  const user = await userFromToken(q, getCookie(SESSION));
  if (user && (await teamOwner(q, user.id))) return inWorkspace();
  return inWorkspace(clearItems, { paid: true });
});

type Credentials = {
  mode: "signin" | "signup";
  email: string;
  password: string;
  acceptTerms?: boolean;
  reminders?: boolean;
};

/** Returns the new state, or a message to show under the form. */
export const authenticate = createServerFn({ method: "POST" })
  .validator((input: Credentials) => input)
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
    // Two limits: per account, so changing address does not help, and per address.
    // A whole office can share one address, so that limit is the looser one.
    if (!allow(`email:${email}`, 10) || !allow(`ip:${address()}`, 300)) return { error: TOO_MANY };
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
  .validator((input: { on: boolean }) => input)
  .handler(async ({ data }) => {
    const q = await database();
    const user = await userFromToken(q, getCookie(SESSION));
    if (user) await setReminderConsent(q, user.id, data.on === true);
    return inWorkspace();
  });

async function signedIn() {
  const q = await database();
  return { q, user: await userFromToken(q, getCookie(SESSION)) };
}

export const beginTrial = createServerFn({ method: "POST" }).handler(async () => {
  const { q, user } = await signedIn();
  if (user && process.env.PAYWALL === "on") await startTrial(q, user.id);
  return inWorkspace();
});

export const joinStaff = createServerFn({ method: "POST" })
  .validator((input: { code: string }) => input)
  .handler(async ({ data }): Promise<{ state: State } | { error: string }> => {
    const { q, user } = await signedIn();
    if (!user) return { error: "Sign in first." };
    if (!allow(`code:${user.id}`, 10)) return { error: TOO_MANY };
    const error = await joinTeam(q, user.id, String(data.code ?? "").slice(0, 40));
    return error ? { error } : { state: await inWorkspace() };
  });

export const changeTeam = createServerFn({ method: "POST" })
  .validator((input: { remove?: string; leave?: boolean; newCode?: boolean }) => input)
  .handler(async ({ data }) => {
    const { q, user } = await signedIn();
    if (user) {
      // The owner id always comes from the session, so nobody can change another team.
      if (data.remove && /^[0-9a-f-]{36}$/i.test(data.remove))
        await removeMember(q, user.id, data.remove);
      if (data.newCode) await teamCode(q, user.id, true);
      const owner = data.leave ? await teamOwner(q, user.id) : null;
      if (owner) await removeMember(q, owner.id, user.id);
    }
    return inWorkspace();
  });

export const signOut = createServerFn({ method: "POST" }).handler(async () => {
  const token = getCookie(SESSION);
  if (token) await endSession(await database(), token);
  deleteCookie(SESSION, { path: "/" });
  deleteCookie(COOKIE, { path: "/" });
});

/** Everything in the owner's lists, for a copy they keep themselves. Staff have no copy of a company's data. */
export const exportData = createServerFn({ method: "POST" }).handler(async () => {
  const { q, user } = await signedIn();
  if (!user || (await teamOwner(q, user.id))) return null;
  const ws = await accountWorkspace(q, user.id, undefined);
  const kinds = ["fleet", "staffdoc", "money", "task"] as const;
  return {
    calendar: await listItems(q, ws),
    tools: await Promise.all(kinds.map(async (kind) => ({ kind, rows: await listRecords(q, ws, kind) }))),
  };
});
