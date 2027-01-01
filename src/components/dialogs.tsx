import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";

import { useWorkspace, type Item } from "~/components/workspace";
import {
  CATEGORIES,
  addDays,
  daysUntil,
  fmtLong,
  fromISO,
  today,
  toISO,
  type Category,
} from "~/lib/demo";
import { REPEATS, repeatLabel } from "~/lib/repeat";
import { buildFeed, nudgeMessage, statusLabel } from "~/lib/engine";
import { MAX_DAYS_AHEAD } from "~/server/store";

function Modal({ title, children }: { title: string; children: ReactNode }) {
  const { setDialog } = useWorkspace();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} className="modal" aria-label={title} onClose={() => setDialog(null)}>
      <div className="cardhead">
        <h2>{title}</h2>
        <button type="button" className="ghost" onClick={() => setDialog(null)}>
          Close
        </button>
      </div>
      {children}
    </dialog>
  );
}

function Actions({ item }: { item: Item }) {
  const { busy, respond, account } = useWorkspace();
  if (item.response === "done") return <span className="pill">Done</span>;
  if (!account?.canEdit) return null;
  return (
    <div className="actions">
      {item.owner !== "Unassigned" && !item.response && (
        <button
          type="button"
          className="ghost"
          disabled={busy}
          onClick={() => respond(item.id, "acknowledged")}
        >
          On it
        </button>
      )}
      <button type="button" className="ghost" disabled={busy} onClick={() => respond(item.id, "done")}>
        Mark done
      </button>
    </div>
  );
}

function Locked() {
  const { account, setDialog } = useWorkspace();
  return (
    <Modal title="Subscribe to add obligations">
      <p className="muted">You can look around. Adding and updating items needs a subscription or a free trial.</p>
      <p>
        <Link to="/subscription" className="more" onClick={() => setDialog(null)}>
          View subscription
        </Link>
      </p>
      {!account?.email && (
        <p>
          <Link to="/account" className="more" onClick={() => setDialog(null)}>
            Already subscribed? Sign in
          </Link>
        </p>
      )}
    </Modal>
  );
}

/** The business owner's choice of who an obligation goes to. */
function SendTo({ value, onChange, disabled }: { value: string; onChange: (id: string) => void; disabled?: boolean }) {
  const { account } = useWorkspace();
  return (
    <label>
      Send to
      <select value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
        <option value="">Nobody in particular</option>
        {account?.team?.members.map((m) => (
          <option key={m.id} value={m.id}>
            {m.email}
          </option>
        ))}
      </select>
    </label>
  );
}

function AddForm({ date: initial }: { date?: string }) {
  const { add, busy, ready, items, saveError, setDialog, account } = useWorkspace();
  const [assignee, setAssignee] = useState("");
  const staff = account?.team?.members.length ?? 0;
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Category>("Client");
  const [owner, setOwner] = useState("");
  const [repeat, setRepeat] = useState("");
  const [date, setDate] = useState(initial ?? toISO(addDays(today(), 21)));
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const clean = title.trim();
    const parsed = fromISO(date);
    if (clean.length < 3) return setError("Give it a name, for example “Monthly client report”.");
    if (!parsed) return setError("Pick a due date.");
    if (daysUntil(parsed) < 0) return setError("Pick a date from today onwards.");
    if (daysUntil(parsed) > MAX_DAYS_AHEAD) return setError("Pick a date within the next year.");
    if (await add({ title: clean, category, owner, due: date, assignee: assignee || undefined, repeat })) setDialog(null);
  }

  return (
    <Modal title="Add obligation">
      <form onSubmit={submit} className="form">
        <label>
          What’s due
          <input
            value={title}
            maxLength={80}
            placeholder="e.g. Monthly client report"
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <div className="two">
          <label>
            Stream
            <select value={category} onChange={(e) => setCategory(e.target.value as Category)}>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          {staff > 0 ? (
            <SendTo value={assignee} onChange={setAssignee} />
          ) : (
          <label>
            Owner
            <input
              list="owners"
              value={owner}
              maxLength={60}
              placeholder="Unassigned"
              onChange={(e) => setOwner(e.target.value)}
            />
            <datalist id="owners">
              {[...new Set(items.map((i) => i.owner))]
                .filter((o) => o !== "Unassigned")
                .map((o) => (
                  <option key={o} value={o} />
                ))}
            </datalist>
          </label>
          )}
        </div>
        <label>
          Due
          <input
            type="date"
            value={date}
            min={toISO(today())}
            max={toISO(addDays(today(), MAX_DAYS_AHEAD))}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <label>
          Repeat
          <select value={repeat} onChange={(e) => setRepeat(e.target.value)}>
            {REPEATS.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {(error || saveError) && (
          <p role="alert" className="error">
            {error || saveError}
          </p>
        )}
        <button type="submit" className="btn" disabled={busy || !ready}>
          {assignee ? "Add and send" : "Add to calendar"}
        </button>
      </form>
    </Modal>
  );
}

export function Dialogs() {
  const { dialog, items, open, responses, saveError, account, send, busy } = useWorkspace();
  if (!dialog) return null;
  if (dialog.kind === "add")
    return account && !account.canEdit ? <Locked /> : <AddForm date={dialog.date} />;

  if (dialog.kind === "item") {
    const item = items.find((i) => i.id === dialog.id);
    if (!item) return null;
    return (
      <Modal key={item.id} title={item.title}>
        <p>
          {item.category}, {fmtLong(fromISO(item.due)!)}, {item.owner}
        </p>
        <p className="muted">{item.detail}</p>
        {item.repeat && item.response !== "done" && <p className="muted">{repeatLabel(item.repeat)}</p>}
        {item.forMe && <p className="pill">Sent to you</p>}
        {item.assignee && !item.forMe && item.response !== "done" && (
          <p className="muted">{item.response ? "They have said they are on it." : "Not acknowledged yet."}</p>
        )}
        {account?.canEdit && item.response !== "done" && Boolean(account.team?.members.length) && (
          <div className="form">
            <SendTo value={item.assignee ?? ""} disabled={busy} onChange={(to) => void send(item.id, to || null)} />
          </div>
        )}
        {saveError && <p className="error">{saveError}</p>}
        <Actions item={item} />
      </Modal>
    );
  }

  const feed = buildFeed(items, responses);
  if (dialog.kind === "feed") {
    return (
      <Modal title="Nudges">
        {feed.length === 0 && <p className="muted">No nudges yet. They appear as dates get close.</p>}
        {feed.map(({ item, state }) => (
          <div key={item.id} className="nudgeline">
            <strong>{item.category} reminder</strong>
            <p>{state === "done" ? `“${item.title}” is done.` : nudgeMessage(item, state)}</p>
            <span className="pill">{statusLabel(item.owner, state)}</span>
            {state !== "done" && <Actions item={item as Item} />}
          </div>
        ))}
        {saveError && <p className="error">{saveError}</p>}
      </Modal>
    );
  }

  const next = open[0];
  return (
    <Modal title="Email preview">
      <p className="muted">Simulated preview. No email is sent.</p>
      {next ? (
        <div className="nudgeline">
          <strong>Subject: {next.title} needs your attention</strong>
          <p>
            {nudgeMessage(next, next.days < 0 ? "overdue" : "open")}
          </p>
        </div>
      ) : (
        <p>Add an obligation to see what its nudge email would say.</p>
      )}
    </Modal>
  );
}
