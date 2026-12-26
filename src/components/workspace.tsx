/** Shared state: one copy of the saved list, used by every page. */
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { daysUntil, fromISO, type Category, type Obligation } from "~/lib/demo";
import type { Response } from "~/lib/engine";
import { clearAll, createItem, getItems, respondToItem } from "~/server/api";
import type { NewItem, Row } from "~/server/store";

export type Item = Obligation & { due: string; response: Response | null };

export type Dialog =
  | { kind: "add"; date?: string }
  | { kind: "item"; id: string }
  | { kind: "feed" }
  | { kind: "email" }
  | null;

function useStore() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);

  /** Every change goes to the database first; the screen shows what was saved. */
  async function sync(request: () => Promise<Row[]>): Promise<boolean> {
    setBusy(true);
    try {
      setRows(await request());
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
    void sync(() => getItems());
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
    detail: r.detail || (r.owner === "Unassigned" ? "No owner assigned" : "Saved"),
    amount: r.amount ?? undefined,
    reference: r.reference ?? undefined,
  }));

  return {
    ready: rows !== null,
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
    add: (input: NewItem) => sync(() => createItem({ data: input })),
    respond: (id: string, response: Response) =>
      sync(() => respondToItem({ data: { id, response } })),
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
