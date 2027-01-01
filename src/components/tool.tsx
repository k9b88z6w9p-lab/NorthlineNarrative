import { Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";

import { REPEATS, repeatLabel } from "~/lib/repeat";
import { celebrate } from "~/components/done-check";
import { Scoreboard } from "~/components/scoreboard";
import { Decode, Rolling, still, toast } from "~/components/fx";
import { daysUntil, fmtLong, fromISO, toISO, today } from "~/lib/demo";
import { moneyTotals, rand, SETTLED, toCsv, TOOLS, type Kind, type NewEntry } from "~/lib/records";
import { toolAction, type ToolState } from "~/server/tools";

function status(days: number) {
  if (days === 0) return "Due today";
  const n = Math.abs(days);
  const unit = n === 1 ? "day" : "days";
  return days > 0 ? `Due in ${n} ${unit}` : `Overdue by ${n} ${unit}`;
}

/** The signed-in person's own tasks that are due now. */
function Today({ rows }: { rows: { id: string; title: string; due: string }[] }) {
  const due = rows.filter((r) => daysUntil(fromISO(r.due)!) <= 0);
  if (!due.length) return null;
  return (
    <section className="card sent">
      <h2>Your tasks today</h2>
      <ul className="records">
        {due.map((r) => (
          <li key={r.id}>
            <strong>{r.title}</strong>
            <span className="pill">{status(daysUntil(fromISO(r.due)!))}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ToolPage({ kind }: { kind: Kind }) {
  const tool = TOOLS[kind];
  const blank: NewEntry = { title: "", detail: tool.detail?.options[0] ?? "", person: "", amount: "", due: "", repeat: "" };
  const [state, setState] = useState<ToolState | null>(null);
  const [form, setForm] = useState(blank);
  const [busy, setBusy] = useState(false);
  // Long lists are drawn a page at a time, so a big team does not slow the phone down.
  const [shown, setShown] = useState(100);
  const [failed, setFailed] = useState<string | null>(null);

  async function send(change: { add?: NewEntry; finish?: string; remove?: string }) {
    setBusy(true);
    try {
      const next = await toolAction({ data: { kind, ...change } });
      setState(next);
      const error = next.access === "ok" ? (next.error ?? null) : null;
      setFailed(error);
      if (!error && next.access === "ok") {
        if (change.finish) celebrate();
        if (change.add) toast(`Added to ${tool.name.toLowerCase()}`);
        if (change.remove) toast("Deleted");
      }
      return !error;
    } catch {
      setFailed("Could not reach the database. Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    setState(null);
    setForm(blank);
    void send({});
  }, [kind]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    // The next task is often for the same person, so keep them selected.
    if (await send({ add: form })) setForm({ ...blank, detail: form.detail, person: kind === "task" ? form.person : "" });
  }

  /** The row folds away first, and comes back if the delete did not happen. */
  async function remove(id: string, row: HTMLElement | null) {
    const fold =
      row && !still()
        ? row.animate(
            [
              { height: `${row.offsetHeight}px`, opacity: 1 },
              { height: "0px", opacity: 0, paddingTop: 0, paddingBottom: 0 },
            ],
            { duration: 280, easing: "ease-in", fill: "forwards" }
          )
        : null;
    await fold?.finished;
    if (!(await send({ remove: id }))) fold?.cancel();
  }

  function download() {
    if (state?.access !== "ok") return;
    const url = URL.createObjectURL(new Blob(["\uFEFF" + toCsv(kind, state.rows)], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `northline-${kind}-${toISO(today())}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const field = (key: keyof NewEntry) => ({
    value: form[key] ?? "",
    onChange: (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value }),
  });

  const totals = kind === "money" && state?.access === "ok" ? moneyTotals(state.rows, toISO(today()).slice(0, 7)) : null;

  return (
    <div className="view">
      <div>
        <h1>
          <Decode text={tool.name} />
        </h1>
        <p className="sub">{tool.sub}</p>
      </div>
      {!state ? (
        <p className="muted" role="status">
          {failed ?? "Loading…"}
        </p>
      ) : state.access === "signin" ? (
        <section className="card">
          <p>
            <Link to="/account" className="more">
              Sign in or create an account to use {tool.name}
            </Link>
          </p>
        </section>
      ) : state.access === "owner-only" ? (
        <section className="card">
          <p>Only the account owner can see {tool.name.toLowerCase()}.</p>
        </section>
      ) : (
        <>
          {totals && (
            <dl className="totals">
              {(
                [
                  ["Owed to you", totals.toCollect],
                  ["You owe", totals.toPay],
                  ["Received this month", totals.received],
                  ["Spent this month", totals.spent],
                  ["Net this month", totals.net],
                ] as const
              ).map(([label, cents]) => (
                <div key={label} className="card">
                  <dt>{label}</dt>
                  <dd>
                    <Rolling value={cents} format={rand} />
                  </dd>
                </div>
              ))}
            </dl>
          )}
          <section className="card">
            {state.canEdit ? (
              <form onSubmit={submit} className="form entry">
                {tool.detail && (
                  <label>
                    {tool.detail.label}
                    <select {...field("detail")}>
                      {tool.detail.options.map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  </label>
                )}
                <label>
                  {tool.title}
                  <input required minLength={2} maxLength={80} {...field("title")} />
                </label>
                {kind === "task" && state.people.length > 0 ? (
                  <label>
                    Send to
                    <select {...field("person")}>
                      <option value="">Nobody in particular</option>
                      {state.people.map((p) => (
                        <option key={p} value={p}>
                          {p === state.me ? `${p} (me)` : p}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : tool.person && (
                  <label>
                    {tool.person}
                    <input maxLength={60} list={kind === "money" ? undefined : "people"} {...field("person")} />
                  </label>
                )}
                {tool.amount && (
                  <label>
                    {tool.amount.label}
                    <input inputMode="decimal" required={tool.amount.required} {...field("amount")} />
                  </label>
                )}
                <label>
                  {tool.due}
                  <input type="date" required {...field("due")} />
                </label>
                <label>
                  Repeat
                  <select {...field("repeat")}>
                    {REPEATS.map(([id, label]) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <datalist id="people">
                  {state.people.map((p) => (
                    <option key={p} value={p} />
                  ))}
                </datalist>
                <button type="submit" className="btn" disabled={busy}>
                  Add to {tool.name.toLowerCase()}
                </button>
              </form>
            ) : (
              <p>
                You can look around. Adding and updating needs a subscription or a free trial.{" "}
                <Link to="/subscription" className="more">
                  View subscription
                </Link>
              </p>
            )}
            {tool.note && <p className="small">{tool.note}</p>}
            {failed && (
              <p role="alert" className="error">
                {failed}
              </p>
            )}
          </section>
          {kind === "task" && (
            <Today rows={state.rows.filter((r) => !r.done && r.person.toLowerCase() === state.me.toLowerCase())} />
          )}
          {kind === "task" && state.boss && <Scoreboard rows={state.rows} me={state.me} />}
          <section className="card">
            <div className="listhead">
              <h2>Your list</h2>
              <button type="button" className="ghost" disabled={!state.rows.length} onClick={download}>
                Download spreadsheet (CSV)
              </button>
            </div>
            {!state.rows.length && <p className="muted">Nothing here yet.</p>}
            <ul className="records">
              {state.rows.slice(0, shown).map((r) => (
                <li key={r.id}>
                  <div>
                    <strong>{r.title}</strong>
                    <span className="small">
                      {[r.detail, r.person, r.amount && rand(Math.round(Number(r.amount) * 100)), fmtLong(fromISO(r.due)!), !r.done && repeatLabel(r.repeat ?? "")]
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                  </div>
                  <span className="pill">
                    {r.done
                      ? SETTLED.includes(r.detail)
                        ? "Recorded"
                        : tool.doneLabel
                      : status(daysUntil(fromISO(r.due)!))}
                  </span>
                  <div className="actions">
                    {!r.done && state.canEdit && (
                      <button
                        type="button"
                        className="ghost"
                        disabled={busy}
                        aria-label={`${tool.done}: ${r.title}`}
                        onClick={() => void send({ finish: r.id })}
                      >
                        {tool.done}
                      </button>
                    )}
                    {state.canDelete && (
                      <button
                        type="button"
                        className="ghost"
                        disabled={busy}
                        aria-label={`Delete ${r.title}`}
                        onClick={(e) => {
                          const row = e.currentTarget.closest("li");
                          if (window.confirm(`Delete “${r.title}”? This cannot be undone.`)) void remove(r.id, row);
                        }}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            {state.rows.length > shown && (
              <button type="button" className="ghost" onClick={() => setShown(shown + 100)}>
                Show more ({state.rows.length - shown} left)
              </button>
            )}
          </section>
        </>
      )}
    </div>
  );
}
