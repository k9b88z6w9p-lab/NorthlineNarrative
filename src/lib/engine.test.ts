import { expect, test } from "bun:test";

import { LEAD_TIMES, buildFeed, nudgeMessage, nudgeState } from "./engine";

const o = { id: "a", title: "X", category: "Tax", owner: "Thandi Nkosi", days: 30 };

test("every stream raises and escalates on its threshold days", () => {
  for (const [category, [raise, escalate]] of Object.entries(LEAD_TIMES)) {
    const at = (days: number) => nudgeState({ ...o, category, days });
    expect(at(raise + 1)).toBeNull();
    expect(at(raise)).toBe("open");
    expect(at(escalate + 1)).toBe("open");
    expect(at(escalate)).toBe("chasing");
    expect(at(0)).toBe("chasing");
    expect(at(-1)).toBe("overdue");
  }
});

test("unknown stream behaves like Compliance", () => {
  expect(nudgeState({ ...o, category: "Other", days: 14 })).toBe("chasing");
});

test("On it stops chasing but not overdue; Done is final", () => {
  expect(nudgeState({ ...o, days: 2 }, "acknowledged")).toBe("acknowledged");
  expect(nudgeState({ ...o, days: -1 }, "acknowledged")).toBe("overdue");
  expect(nudgeState({ ...o, days: -1 }, "done")).toBe("done");
});

test("message never invents an amount or a notification", () => {
  const text = nudgeMessage({ ...o, days: 2 }, "chasing");
  expect(text).toBe("“X” is due in 2 days, owner: Thandi Nkosi. Nobody has picked it up yet.");
});

test("feed is ordered by state, then due date", () => {
  const items = [
    { ...o, id: "open", days: 15 },
    { ...o, id: "late", days: -2 },
    { ...o, id: "chase6", days: 6 },
    { ...o, id: "chase2", days: 2 },
    { ...o, id: "done", days: 1 },
  ];
  expect(buildFeed(items, { done: "done" }).map((n) => n.item.id)).toEqual([
    "late",
    "chase2",
    "chase6",
    "open",
    "done",
  ]);
});
