import { createFileRoute } from "@tanstack/react-router";

import { Board } from "~/components/board";
import { Decode, Rolling } from "~/components/fx";
import { RailLegend, TimelineRail } from "~/components/timeline";
import { useWorkspace } from "~/components/workspace";
import { WINDOW_DAYS, fmtLong, fromISO } from "~/lib/demo";

export const Route = createFileRoute("/calendar")({
  head: () => ({ meta: [{ title: "Obligation calendar — Northline Narrative" }] }),
  component: CalendarPage,
});

function CalendarPage() {
  const { items, open, done, ready, busy, clear, setDialog, account } = useWorkspace();
  const soon = open.filter((i) => i.days <= WINDOW_DAYS);
  const week = open.filter((i) => i.days >= 0 && i.days <= 7).length;
  const overdue = open.filter((i) => i.days < 0).length;
  const count = (n: number) => (ready ? String(n) : "–");
  const stats = [
    { label: "Active obligations", n: open.length, note: "On your horizon" },
    {
      label: "Due this week",
      n: week,
      note: overdue ? `${overdue} overdue as well` : "Keep these in focus",
    },
    { label: "Completed", n: done.length, note: "Commitments fulfilled" },
  ] as const;

  return (
    <div className="view">
      <div className="pagehead">
        <div>
          <h1>
            <Decode text="Obligation calendar" />
          </h1>
          <p className="sub">Every date you have committed to.</p>
        </div>
        <button type="button" className="btn" onClick={() => setDialog({ kind: "add" })}>
          + Add obligation
        </button>
      </div>
      <div className="card stats">
        {stats.map((s) => (
          <div key={s.label} className="stat">
            <span>{s.label}</span>
            <b>{ready ? <Rolling value={s.n} format={count} /> : "–"}</b>
            <small>{s.note}</small>
          </div>
        ))}
      </div>
      {open.some((i) => i.forMe) && (
        <section className="card sent">
          <h2>Sent to you</h2>
          {open
            .filter((i) => i.forMe)
            .map((i) => (
              <button type="button" key={i.id} className="row" onClick={() => setDialog({ kind: "item", id: i.id })}>
                <strong>{i.title}</strong>
                <small>
                  {fmtLong(fromISO(i.due)!)}
                  {i.response ? ", You are on it" : ""}
                </small>
                <span className="arr">›</span>
              </button>
            ))}
        </section>
      )}
      <Board />
      <section className="card">
        <div className="cardhead">
          <div>
            <h2>Next {WINDOW_DAYS} days</h2>
            <p>Open items by due date</p>
          </div>
        </div>
        <TimelineRail items={soon} onSelect={(id) => setDialog({ kind: "item", id })} />
        <RailLegend items={soon} />
      </section>
      <section className="card">
        <div className="cardhead">
          <h2>All obligations</h2>
          <button
            type="button"
            className="ghost"
            disabled={busy || items.length === 0 || !account?.canEdit || Boolean(account.memberOf)}
            onClick={() => {
              if (window.confirm("Delete everything in this list? This cannot be undone.")) void clear();
            }}
          >
            Clear all
          </button>
        </div>
        {ready && items.length === 0 && <p className="muted">Your list is empty.</p>}
        {items.map((i) => (
          <button type="button" key={i.id} className="row" onClick={() => setDialog({ kind: "item", id: i.id })}>
            <strong className={i.response === "done" ? "struck" : undefined}>{i.title}</strong>
            <small>
              {fmtLong(fromISO(i.due)!)}, {i.category}, {i.owner}
              {i.response === "done" ? ", Done" : ""}
            </small>
            <span className="arr">›</span>
          </button>
        ))}
      </section>
    </div>
  );
}
