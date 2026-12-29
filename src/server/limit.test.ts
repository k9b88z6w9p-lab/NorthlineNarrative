import { expect, test } from "bun:test";

import { allow, WINDOW_MS } from "./limit";

test("the eleventh attempt in 15 minutes is refused, then allowed again later", () => {
  for (let i = 0; i < 10; i++) expect(allow("a@example.com", 10, 1000 + i)).toBe(true);
  expect(allow("a@example.com", 10, 2000)).toBe(false);
  expect(allow("b@example.com", 10, 2000)).toBe(true);
  expect(allow("a@example.com", 10, 3000 + WINDOW_MS)).toBe(true);
});
