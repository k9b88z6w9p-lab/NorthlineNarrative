import { Board } from "~/components/board";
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
          <h1>A clear view of what’s ahead.</h1>
          <p className="sub">Your deadlines. Your commitments. No loose ends.</p>
        </div>
        <button type="button" className="btn" onClick={() => setDialog({ kind: "add" })}>
          + Add obligation
        </button>
      </div>
      <div className="hero">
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
        <span className="herolink">Your next chapter starts here ↗</span>
      </div>
      <div className="stats">
        {stats.map((s) => (
          <div key={s.label} className="card stat">
            <span>{s.label}</span>
            <b>{count(s.n)}</b>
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
