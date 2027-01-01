/** Shared state: one copy of the saved list, used by every page. */
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { celebrate } from "~/components/done-check";
import { toast } from "~/components/fx";
import { daysUntil, fromISO, type Category, type Obligation } from "~/lib/demo";
import type { Response } from "~/lib/engine";
import {
  authenticate,
  beginTrial,
  changeTeam,
  joinStaff,
  clearAll,
  createItem,
  getState,
  respondToItem,
  sendItem,
  setReminders,
  signOut,
  type State,
} from "~/server/api";
import type { NewItem } from "~/server/store";

export type Item = Obligation & {
  due: string;
  response: Response | null;
  assignee: string | null;
  forMe: boolean;
  repeat?: string;
};

export type Dialog =
  | { kind: "add"; date?: string }
  | { kind: "item"; id: string }
  | { kind: "feed" }
  | { kind: "email" }
  | null;

function useStore() {
  const [state, setState] = useState<State | null>(null);
  const rows = state?.rows ?? null;
  const [busy, setBusy] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);

  /** Every change goes to the database first; the screen shows what was saved. */
  async function sync(request: () => Promise<State>): Promise<boolean> {
    setBusy(true);
    try {
      setState(await request());
      setSaveError(null);
      return true;
    } catch {
      setSaveError("Could not reach the database. Nothing was changed; please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    void sync(() => getState());
  }, []);

  const items: Item[] = (rows ?? []).map((r) => ({
    id: r.id,
    title: r.title,
    with: r.party || "Added by your team",
    category: r.category as Category,
    owner: r.owner,
    ownerRole: "",
    days: daysUntil(fromISO(r.due)!),
    due: r.due,
    response: r.response,
    assignee: r.assignee,
    forMe: r.forMe,
    repeat: r.repeat,
    detail: r.detail || (r.owner === "Unassigned" ? "No owner assigned" : "Saved"),
    amount: r.amount ?? undefined,
    reference: r.reference ?? undefined,
  }));

  return {
    ready: rows !== null,
    account: state?.account ?? null,
    reveal,
    endReveal: () => setReveal(false),
    /** Returns a message when sign-in fails, otherwise null. */
    signIn: async (
      mode: "signin" | "signup",
      email: string,
      password: string,
      consent: { acceptTerms: boolean; reminders: boolean }
    ) => {
      try {
        const result = await authenticate({ data: { mode, email, password, ...consent } });
        if ("error" in result) return result.error;
        // Set together, so the workspace never flashes up before the logo.
        setReveal(true);
        setState(result.state);
        return null;
      } catch {
        return "Something went wrong. Please try again.";
      }
    },
    // A full reload so nothing from the account stays on screen.
    signOut: async () => {
      await signOut();
      window.location.assign("/");
    },
    beginTrial: () => sync(() => beginTrial()),
    changeTeam: (data: { remove?: string; leave?: boolean; newCode?: boolean }) =>
      sync(() => changeTeam({ data })),
    /** Returns a message when the code is refused, otherwise null. */
    joinStaff: async (code: string) => {
      try {
        const result = await joinStaff({ data: { code } });
        if ("error" in result) return result.error;
        setState(result.state);
        return null;
      } catch {
        return "Something went wrong. Please try again.";
      }
    },
    setReminders: async (on: boolean) => {
      const saved = await sync(() => setReminders({ data: { on } }));
      if (saved) toast(on ? "Email reminders on" : "Email reminders off");
      return saved;
    },
    busy,
    saveError,
    dialog,
    setDialog,
    items,
    open: items.filter((i) => i.response !== "done").sort((a, b) => a.days - b.days),
    done: items.filter((i) => i.response === "done"),
    responses: Object.fromEntries(
      items.flatMap((i) => (i.response ? [[i.id, i.response]] : []))
    ) as Record<string, Response>,
    add: async (input: NewItem) => {
      const saved = await sync(() => createItem({ data: input }));
      if (saved && state?.account.canEdit) toast(input.assignee ? "Added and sent" : "Added to your calendar");
      return saved;
    },
    respond: async (id: string, response: Response) => {
      const saved = await sync(() => respondToItem({ data: { id, response } }));
      // The server leaves a view-only account unchanged, which the dialog already explains.
      if (saved && response === "done" && state?.account.canEdit) celebrate();
      return saved;
    },
    send: async (id: string, to: string | null) => {
      const saved = await sync(() => sendItem({ data: { id, to } }));
      if (saved) toast(to ? "Sent" : "Taken back");
      return saved;
    },
    clear: () => sync(() => clearAll()),
  };
}

const Context = createContext<ReturnType<typeof useStore> | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  return <Context.Provider value={useStore()}>{children}</Context.Provider>;
}

export function useWorkspace() {
  const value = useContext(Context);
  if (!value) throw new Error("useWorkspace needs WorkspaceProvider");
  return value;
}
