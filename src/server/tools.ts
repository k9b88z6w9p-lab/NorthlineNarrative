/** Server functions for fleet, staff documents, money and team tasks. */
import { createServerFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";

import { TOOLS, type Entry, type Kind, type NewEntry } from "~/lib/records";

import { accountWorkspace, paidUntil, userFromToken } from "./account";
import { database } from "./db";
import { addRecord, deleteRecord, finishRecord, isKind, listRecords } from "./records";
import { teamMembers, teamOwner, trial } from "./team";

export type ToolState =
  | { access: "signin" }
  | { access: "owner-only" }
  | {
      access: "ok";
      rows: Entry[];
      canEdit: boolean;
      canDelete: boolean;
      /** False for staff on someone else's team. */
      boss: boolean;
      /** Teammates who can be assigned work. */
      people: string[];
      /** The signed-in person's email address. */
      me: string;
      error?: string;
    };

type Change = { add?: NewEntry; finish?: string; remove?: string };

export const toolAction = createServerFn({ method: "POST" })
  .validator((input: { kind: Kind } & Change) => input)
  .handler(async ({ data }): Promise<ToolState> => {
    const { kind } = data;
    if (!isKind(kind)) throw new Error("Unknown list.");
    const q = await database();
    const user = await userFromToken(q, getCookie("nn_session"));
    if (!user) return { access: "signin" };
    const owner = await teamOwner(q, user.id);
    if (owner && TOOLS[kind].ownerOnly) return { access: "owner-only" };
    const payer = owner?.id ?? user.id;
    const canEdit =
      process.env.PAYWALL !== "on" ||
      (await paidUntil(q, payer)) !== null ||
      (!owner && (await trial(q, user.id))?.active === true);
    const ws = await accountWorkspace(q, payer, owner ? undefined : getCookie("cadence_ws"));
    const canDelete = canEdit && !owner;
    let error: string | undefined;
    // Staff see, and can finish, only the tasks given to them. The owner sees everyone's.
    const mine = (rows: Entry[]) =>
      owner && kind === "task" ? rows.filter((r) => r.person.trim().toLowerCase() === user.email.toLowerCase()) : rows;
    try {
      if (data.add || data.finish || data.remove) {
        if (!canEdit) throw new Error("A subscription is needed to make changes.");
        // A task a staff member leaves unassigned is their own, so it does not vanish from their list.
        if (data.add) {
          const own = owner && kind === "task" && !data.add.person.trim();
          await addRecord(q, ws, kind, own ? { ...data.add, person: user.email } : data.add);
        }
        if (data.finish) {
          if (!mine(await listRecords(q, ws, kind)).some((r) => r.id === data.finish))
            throw new Error("That task is not yours.");
          await finishRecord(q, ws, kind, data.finish);
        }
        if (data.remove) {
          if (!canDelete) throw new Error("Only the account owner can delete.");
          await deleteRecord(q, ws, kind, data.remove);
        }
      }
    } catch (e) {
      error = e instanceof Error ? e.message : "Nothing was changed.";
    }
    // Everyone on a team can send a task to anyone else on it.
    const members = owner && kind !== "task" ? [] : (await teamMembers(q, payer)).map((m) => m.email);
    const boss = owner?.email ?? user.email;
    const people = kind === "task" && members.length ? [boss, ...members] : members;
    return { access: "ok", rows: mine(await listRecords(q, ws, kind)), canEdit, canDelete, boss: !owner, people, me: user.email, error };
  });
