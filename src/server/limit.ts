/** Stops password guessing. Held in memory, which is enough while the site runs as one server. */
const hits = new Map<string, number[]>();
export const WINDOW_MS = 15 * 60 * 1000;

/** Records one attempt and returns false once there have been more than `max` in the window. */
export function allow(key: string, max: number, now = Date.now()): boolean {
  if (hits.size > 10_000) {
    for (const [k, times] of hits) if (now - times[times.length - 1] > WINDOW_MS) hits.delete(k);
  }
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(key, recent.slice(-(max + 1)));
  return recent.length <= max;
}
