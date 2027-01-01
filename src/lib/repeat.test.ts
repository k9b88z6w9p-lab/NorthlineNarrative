import { expect, test } from "bun:test";

import { nextDue } from "./repeat";

test("moves a date on", () => {
  expect(nextDue("2027-01-31", "monthly", 31)).toBe("2027-02-28");
  expect(nextDue("2027-02-28", "monthly", 31)).toBe("2027-03-31");
  expect(nextDue("2027-12-15", "monthly", 15)).toBe("2028-01-15");
  expect(nextDue("2028-02-29", "yearly", 29)).toBe("2029-02-28");
  expect(nextDue("2027-12-29", "weekly", 29)).toBe("2028-01-05");
});
