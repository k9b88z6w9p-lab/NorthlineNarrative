/** A live countdown to the next open date, shown at the top of the Overview. */
import { useEffect, useState, type CSSProperties } from "react";

import { useWorkspace } from "~/components/workspace";
import { fmtLong, fromISO } from "~/lib/demo";

export function NextUp() {
  const { open, ready, setDialog } = useWorkspace();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (!ready || now === null) return null;
  // The soonest date that has not passed; otherwise the most overdue one.
  const next = open.find((i) => i.days >= 0) ?? open[0];
  if (!next) {
    return (
      <div className="nextup">
        <div>
          <p className="muted">Nothing is due yet.</p>
          <button type="button" className="btn" onClick={() => setDialog({ kind: "add" })}>
            Add your first date
          </button>
        </div>
      </div>
    );
  }

  // The day counts as open until midnight.
  const end = fromISO(next.due)!;
  end.setHours(23, 59, 59, 999);
  const left = Math.max(0, Math.floor((end.getTime() - now) / 1000));
  const days = Math.floor(left / 86400);
  const pad = (n: number) => String(n).padStart(2, "0");
  const late = next.days < 0;
  // The ring fills over the last 30 days.
  const filled = late ? 1 : 1 - Math.min(30, days) / 30;

  return (
    <button type="button" className="nextup" onClick={() => setDialog({ kind: "item", id: next.id })}>
      <span className="ring" style={{ "--filled": filled } as CSSProperties}>
        <span>
          <b>{late ? -next.days : days}</b>
          <small>{late ? "days over" : days === 1 ? "day" : "days"}</small>
        </span>
      </span>
      <span className="what">
        <small>{late ? "Overdue" : "Next up"}</small>
        <strong>{next.title}</strong>
        <span className="muted">{fmtLong(end)}</span>
        {!late && (
          <span className="clock" aria-hidden="true">
            {pad(Math.floor(left / 3600) % 24)}:{pad(Math.floor(left / 60) % 60)}:{pad(left % 60)}
          </span>
        )}
      </span>
    </button>
  );
}
