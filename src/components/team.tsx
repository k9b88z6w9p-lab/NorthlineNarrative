import { useState, type FormEvent } from "react";

import { AvatarFan } from "~/components/fx";
import { useWorkspace } from "~/components/workspace";
import { PLANS } from "~/lib/plans";

export function Team() {
  const { account, changeTeam, joinStaff, busy } = useWorkspace();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  if (!account?.email) return null;

  async function join(e: FormEvent) {
    e.preventDefault();
    setError(await joinStaff(code));
  }

  if (account.memberOf)
    return (
      <section className="card account">
        <h2>Your team</h2>
        <p>
          You share the list of <strong>{account.memberOf}</strong>.
        </p>
        <button type="button" className="ghost" disabled={busy} onClick={() => void changeTeam({ leave: true })}>
          Leave this team
        </button>
      </section>
    );

  if (account.team)
    return (
      <section className="card account">
        <h2>Your staff</h2>
        <p>
          Up to {PLANS[account.plan ?? "business"].size} people, including you. Staff create their own account, then enter this code
          on their Account page:
        </p>
        <p className="code">{account.team.code}</p>
        <p className="small">Anyone with the code can see and change your list, so share it only with staff.</p>
        <button type="button" className="ghost" disabled={busy} onClick={() => void changeTeam({ newCode: true })}>
          Make a new code
        </button>
        <AvatarFan emails={account.team.members.map((m) => m.email)} />
        {account.team.members.map((m) => (
          <div key={m.id} className="member">
            <span>{m.email}</span>
            <button
              type="button"
              className="ghost"
              disabled={busy}
              aria-label={`Remove ${m.email}`}
              onClick={() => void changeTeam({ remove: m.id })}
            >
              Remove
            </button>
          </div>
        ))}
      </section>
    );

  return (
    <section className="card account">
      <h2>Joining your company’s team?</h2>
      <form onSubmit={join} className="form">
        <label>
          Staff code from your employer
          <input required value={code} maxLength={40} onChange={(e) => setCode(e.target.value)} />
        </label>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button type="submit" className="btn" disabled={busy}>
          Join team
        </button>
      </form>
    </section>
  );
}
