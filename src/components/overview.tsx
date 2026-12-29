import { Link } from "@tanstack/react-router";

import { Board } from "~/components/board";
import { Decode, Rolling, still } from "~/components/fx";
import { Icon } from "~/components/icons";
import { Ridges } from "~/components/ridges";
import { useWorkspace } from "~/components/workspace";
import { today } from "~/lib/demo";

export function Overview() {
  const { open, done, ready, setDialog } = useWorkspace();
  const week = open.filter((i) => i.days >= 0 && i.days <= 7).length;
  const overdue = open.filter((i) => i.days < 0).length;
  const count = (n: number) => (ready ? String(n).padStart(2, "0") : "–");
  const stats = [
    { label: "Active obligations", n: open.length, note: "On your horizon", icon: "layers" },
    {
      label: "Due this week",
      n: week,
      note: overdue ? `${overdue} overdue as well` : "Keep these in focus",
      icon: "clock",
    },
    { label: "Completed", n: done.length, note: "Commitments fulfilled", icon: "check" },
  ] as const;

  return (
    <div className="view">
      <div className="pagehead">
        <div>
          <p className="eyebrow">
            <Icon name="cal" />
            <span suppressHydrationWarning>
              {today().toLocaleDateString("en-GB", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
            </span>
          </p>
          <h1>
            <Decode text="A clear view of what’s ahead." />
          </h1>
          <p className="sub">Your deadlines. Your commitments. No loose ends.</p>
        </div>
        <button type="button" className="btn" onClick={() => setDialog({ kind: "add" })}>
          + Add obligation
        </button>
      </div>
      <div
        className="hero"
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse" || still()) return;
          const box = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty("--px", String((e.clientX - box.left) / box.width - 0.5));
          e.currentTarget.style.setProperty("--py", String((e.clientY - box.top) / box.height - 0.5));
        }}
        onPointerLeave={(e) => {
          e.currentTarget.style.removeProperty("--px");
          e.currentTarget.style.removeProperty("--py");
        }}
      >
        <Ridges />
        <div className="herotext">
          <p className="kicker">Clarity. Commitment. Consistency.</p>
          <p className="big">
            Every obligation.
            <br />
            <em>Accounted for.</em>
          </p>
          <p>
            Set the date. Stay ahead. Own the outcome.
            <br />A clear line of sight to everything you have to do.
          </p>
        </div>
        <Link to="/tour" className="herolink">
          Your next chapter starts here ↗
        </Link>
      </div>
      <div className="stats">
        {stats.map((s) => (
          <div key={s.label} className="card stat">
            <span>{s.label}</span>
            <b>{ready ? <Rolling value={s.n} format={count} /> : "–"}</b>
            <small>↗ {s.note}</small>
            <i>
              <Icon name={s.icon} />
            </i>
          </div>
        ))}
      </div>
      <Board />
    </div>
  );
}
