import { today, toISO } from "~/lib/demo";
import type { Entry } from "~/lib/records";
import { scoreboard } from "~/lib/scoreboard";

export function Scoreboard({ rows, me }: { rows: Entry[]; me: string }) {
  const scores = scoreboard(rows, toISO(today()));
  if (!scores.length) return null;
  return (
    <section className="card">
      <h2>Who’s getting it done</h2>
      <table className="scores">
        <thead>
          <tr>
            <th scope="col">Person</th>
            <th scope="col">Done</th>
            <th scope="col">On time</th>
            <th scope="col">To do</th>
            <th scope="col">Late</th>
          </tr>
        </thead>
        <tbody>
          {scores.map((s) => (
            <tr key={s.person.toLowerCase()}>
              <th scope="row">{s.person.toLowerCase() === me.toLowerCase() ? `${s.person} (me)` : s.person}</th>
              <td>{s.done}</td>
              <td>{s.onTime}</td>
              <td>{s.open}</td>
              <td className={s.late ? "late" : undefined}>{s.late}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="small">
        “Done” and “On time” count this month. A task counts for the person it is assigned to, and deleted tasks drop off.
      </p>
    </section>
  );
}
