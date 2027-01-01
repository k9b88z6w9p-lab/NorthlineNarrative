/** Who is getting their tasks done. A task counts for the person it is assigned to. */
import type { Entry } from "~/lib/records";

export type Score = { person: string; done: number; onTime: number; open: number; late: number };

/** `today` is YYYY-MM-DD. Done and on time cover this month; open and late cover everything unfinished. */
export function scoreboard(rows: Entry[], today: string): Score[] {
  const month = today.slice(0, 7);
  const scores = new Map<string, Score>();
  for (const r of rows) {
    const name = r.person.trim();
    if (!name) continue;
    const key = name.toLowerCase();
    const score = scores.get(key) ?? { person: name, done: 0, onTime: 0, open: 0, late: 0 };
    scores.set(key, score);
    if (!r.done) {
      score.open++;
      if (r.due < today) score.late++;
    } else if (r.done.startsWith(month)) {
      score.done++;
      if (r.done <= r.due) score.onTime++;
    }
  }
  return [...scores.values()].sort((a, b) => b.onTime - a.onTime || b.done - a.done || a.late - b.late);
}
