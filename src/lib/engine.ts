/** Deterministic agent rules. No storage, no sending: callers decide what to do with the result. */

/** [raise, escalate] in days before the due date. Unknown streams use Compliance. */
export const LEAD_TIMES: Record<string, readonly [number, number]> = {
  Tax: [21, 7],
  Payroll: [7, 3],
  Insurance: [30, 10],
  Licence: [30, 14],
  Filing: [21, 7],
  Audit: [60, 21],
  Compliance: [30, 14],
  Client: [14, 5],
};

export type Response = "acknowledged" | "done";
export type NudgeState = "overdue" | "chasing" | "open" | "acknowledged" | "done";

export type NudgeInput = {
  title: string;
  category: string;
  owner: string;
  days: number;
  amount?: string;
  reference?: string;
};

export const leadTimes = (category: string) => LEAD_TIMES[category] ?? LEAD_TIMES.Compliance;

export const agentName = (category: string) =>
  `${category in LEAD_TIMES ? category : "Compliance"} agent`;

/** The nudge state today, or null when no nudge is due yet. */
export function nudgeState(o: NudgeInput, response?: Response): NudgeState | null {
  if (response === "done") return "done";
  if (o.days < 0) return "overdue";
  if (response === "acknowledged") return "acknowledged";
  const [raise, escalate] = leadTimes(o.category);
  if (o.days <= escalate) return "chasing";
  return o.days <= raise ? "open" : null;
}

const plural = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

export function nudgeMessage(o: NudgeInput, state: NudgeState): string {
  const when =
    o.days < 0 ? `${plural(-o.days)} overdue` : o.days === 0 ? "due today" : `due in ${plural(o.days)}`;
  const facts = [
    `“${o.title}” is ${when}`,
    o.amount,
    o.reference && `reference ${o.reference}`,
    o.owner === "Unassigned" ? "no owner assigned" : `owner: ${o.owner}`,
  ].filter(Boolean);
  const tail =
    state === "chasing"
      ? " Nobody has picked it up yet."
      : state === "overdue"
        ? " It is not marked done."
        : "";
  return `${facts.join(", ")}.${tail}`;
}

export function statusLabel(owner: string, state: NudgeState): string {
  const who = owner === "Unassigned" ? "an owner" : owner.split(" ")[0];
  return {
    overdue: "Overdue",
    chasing: `Chasing ${who}`,
    open: `Waiting on ${who}`,
    acknowledged: `${who} is on it`,
    done: "Done",
  }[state];
}

const ORDER: NudgeState[] = ["overdue", "chasing", "open", "acknowledged", "done"];

/** Most urgent state first, then soonest due date. */
export function buildFeed<T extends NudgeInput & { id: string }>(
  items: T[],
  responses: Record<string, Response>
) {
  return items
    .flatMap((item) => {
      const state = nudgeState(item, responses[item.id]);
      return state ? [{ item, state }] : [];
    })
    .sort((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state) || a.item.days - b.item.days);
}
