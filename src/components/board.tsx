/** The calendar, the "On the horizon" list and the nudge card. */
import { useState } from "react";

import { useWorkspace } from "~/components/workspace";
import { addDays, daysUntil, fmtLong, fromISO, today, toISO, type Category } from "~/lib/demo";
import { MAX_DAYS_AHEAD } from "~/server/store";

const GROUPS = [
  { name: "Money", tone: "amber", streams: ["Tax", "Payroll", "Insurance"] },
  { name: "Legal", tone: "blue", streams: ["Licence", "Filing", "Audit", "Compliance"] },
  { name: "Client", tone: "lime", streams: ["Client"] },
];
const tone = (c: Category) => GROUPS.find((g) => g.streams.includes(c))?.tone ?? "lime";

function Calendar() {
  const { items, ready, setDialog } = useWorkspace();
  const now = today();
  const [offset, setOffset] = useState(0);
  const first = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const lead = (first.getDay() + 6) % 7;
  const length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((lead + length) / 7) * 7 }, (_, i) =>
    addDays(first, i - lead)
  );

  return (
    <section className="card calendar">
      <div className="cardhead">
        <div>
          <h2>Obligation calendar</h2>
          <p>Your commitments, in one clear view.</p>
        </div>
        <div className="monthnav">
          <button type="button" className="ghost" aria-label="Previous month" onClick={() => setOffset(offset - 1)}>
            ‹
          </button>
          <strong>{first.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</strong>
          <button type="button" className="ghost" aria-label="Next month" onClick={() => setOffset(offset + 1)}>
            ›
          </button>
          <button type="button" className="ghost" onClick={() => setOffset(0)}>
            Today
          </button>
        </div>
      </div>
      <div className="month">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <b key={d}>{d}</b>
        ))}
        {cells.map((date) => {
          const iso = toISO(date);
          const days = daysUntil(date);
          const addable = ready && days >= 0 && days <= MAX_DAYS_AHEAD;
          return (
            <div
              key={iso}
              className={`day${date.getMonth() !== first.getMonth() ? " out" : ""}${days === 0 ? " now" : ""}`}
            >
              <button
                type="button"
                className="num"
                disabled={!addable}
                aria-label={`Add an obligation on ${fmtLong(date)}`}
                onClick={() => setDialog({ kind: "add", date: iso })}
              >
                <span>{date.getDate()}</span>
              </button>
              {items
                .filter((i) => i.due === iso)
                .map((i) => (
                  <button
                    type="button"
                    key={i.id}
                    title={i.title}
                    className={`event ${tone(i.category)}${i.response === "done" ? " struck" : ""}`}
                    onClick={() => setDialog({ kind: "item", id: i.id })}
                  >
                    {i.title}
                  </button>
                ))}
            </div>
          );
        })}
      </div>
      <div className="legend">
        {GROUPS.map((g) => (
          <span key={g.name} className={g.tone}>
            {g.name}
          </span>
        ))}
        <em>Select a date to add an obligation</em>
      </div>
    </section>
  );
}

function Horizon() {
  const { open, ready, setDialog } = useWorkspace();
  return (
    <section className="card">
      <div className="cardhead">
        <h2>On the horizon</h2>
        <span className="pill">{ready ? `${open.length} active` : "Loading…"}</span>
      </div>
      {ready && open.length === 0 && <p className="muted">Nothing on your horizon yet.</p>}
      {open.slice(0, 4).map((i) => (
        <button type="button" key={i.id} className="row" onClick={() => setDialog({ kind: "item", id: i.id })}>
          <span className="tag">
            {i.days < 0
              ? `${-i.days} ${i.days === -1 ? "day" : "days"} overdue`
              : i.days === 0
                ? "Due today"
                : `Due in ${i.days} ${i.days === 1 ? "day" : "days"}`}
          </span>
          <strong>{i.title}</strong>
          <small>
            {fmtLong(fromISO(i.due)!)} · {i.category}
          </small>
          <span className="arr">›</span>
        </button>
      ))}
      <p className="foot">The closer the date, the stronger the nudge.</p>
    </section>
  );
}

export function Board() {
  const { setDialog, account } = useWorkspace();
  return (
    <div className="split">
      <Calendar />
      <aside aria-label="Nudges">
        <Horizon />
        <section className="card nudge">
          <h3>A nudge. Not a choice.</h3>
          <p>
            Your obligations don’t wait. We bring approaching deadlines into focus, to help you stay
            ahead.
          </p>
          <div>
            <button type="button" className="link" onClick={() => setDialog({ kind: "feed" })}>
              ● View in-site nudges
            </button>
            {account?.emailReminders ? (
              <span>Email reminders for subscribers</span>
            ) : (
              <button type="button" className="link plain" onClick={() => setDialog({ kind: "email" })}>
                Preview a reminder email
              </button>
            )}
          </div>
        </section>
      </aside>
    </div>
  );
}
