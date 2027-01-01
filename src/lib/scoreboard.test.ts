import { expect, test } from "bun:test";

import { scoreboard } from "./scoreboard";

const task = (person: string, due: string, done: string | null) =>
  ({ id: due + person, title: "t", detail: "", person, amount: null, due, done }) as Parameters<typeof scoreboard>[0][number];

test("counts each person's work", () => {
  const rows = [
    task("a@x.co", "2027-01-05", "2027-01-04"),
    task("A@x.co", "2027-01-02", "2027-01-03"),
    task("a@x.co", "2026-12-01", "2026-12-01"),
    task("b@x.co", "2027-01-01", null),
    task("b@x.co", "2027-02-01", null),
    task("", "2027-01-01", null),
  ];
  expect(scoreboard(rows, "2027-01-10")).toEqual([
    { person: "a@x.co", done: 2, onTime: 1, open: 0, late: 0 },
    { person: "b@x.co", done: 0, onTime: 0, open: 2, late: 1 },
  ]);
});
