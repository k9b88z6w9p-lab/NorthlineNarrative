import { createFileRoute } from "@tanstack/react-router";

import { Board } from "~/components/board";
import { Decode } from "~/components/fx";
import { RailLegend, TimelineRail } from "~/components/timeline";
import { useWorkspace } from "~/components/workspace";
import { WINDOW_DAYS, fmtLong, fromISO } from "~/lib/demo";

export const Route = createFileRoute("/calendar")({
  head: () => ({ meta: [{ title: "Obligation calendar — Northline Narrative" }] }),
  component: CalendarPage,
});

function CalendarPage() {
  const { items, open, ready, busy, clear, setDialog, account } = useWorkspace();
  const soon = open.filter((i) => i.days <= WINDOW_DAYS);
  return (
    <div className="view">
      <div className="pagehead">
        <div>
          <p className="eyebrow">Plan ahead</p>
          <h1>
            <Decode text="Obligation calendar" />
          </h1>
          <p className="sub">Every date you have committed to.</p>
        </div>
        <button type="button" className="btn" onClick={() => setDialog({ kind: "add" })}>
          + Add obligation
        </button>
      </div>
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
              {fmtLong(fromISO(i.due)!)} · {i.category} · {i.owner}
              {i.response === "done" ? " · Done" : ""}
            </small>
            <span className="arr">›</span>
          </button>
        ))}
      </section>
    </div>
  );
}
