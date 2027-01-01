import { createFileRoute, Link } from "@tanstack/react-router";

import { Backup } from "~/components/backup";
import { Team } from "~/components/team";
import { useWorkspace } from "~/components/workspace";
import { fmtLong, fromISO } from "~/lib/demo";
import { PLANS } from "~/lib/plans";

import site from "../../site.json";

export const Route = createFileRoute("/account")({
  head: () => ({ meta: [{ title: "Account — Northline Narrative" }] }),
  component: AccountPage,
});

// Signed-out visitors get the sign-in screen instead (see components/front.tsx).
function AccountPage() {
  const { account, signOut, setReminders, busy: saving, saveError } = useWorkspace();
  if (!account?.email) return null;

  return (
    <div className="view">
      <div>
        <h1>My account</h1>
        <p className="sub">Your list follows your account to any device.</p>
      </div>
      <section className="card account">
        <p>
          Signed in as <strong>{account.email}</strong>
        </p>
        <p className="muted">
          {account.paidUntil
            ? `${account.plan ? PLANS[account.plan].name : ""} subscription paid up to ${fmtLong(fromISO(account.paidUntil)!)}.`
            : account.trial?.active
              ? `Free trial until ${fmtLong(fromISO(account.trial.until)!)}.`
              : "No active subscription."}
        </p>
        {!account.paidUntil && (
          <Link to="/subscription" className="more">
            View subscription
          </Link>
        )}
        {account.emailReminders && (
          <>
            <label className="check">
              <input
                type="checkbox"
                checked={account.reminderConsent}
                disabled={saving}
                onChange={(e) => void setReminders(e.target.checked)}
              />
              Email me reminders about my due dates (paid accounts)
            </label>
            <p className="small">Add {site.supportEmail} to your contacts so reminders don’t land in spam.</p>
          </>
        )}
        {saveError && (
          <p role="alert" className="error">
            {saveError}
          </p>
        )}
        <button type="button" className="ghost" onClick={() => void signOut()}>
          Sign out
        </button>
      </section>
      <Team />
      {!account.memberOf && <Backup />}
      <section className="card account">
        <h2>Put it on your phone like an app</h2>
        <p className="muted">
          Android: open this site in Chrome, tap the three dots, then “Add to Home screen”. iPhone: open it in Safari,
          tap Share, then “Add to Home Screen”.
        </p>
      </section>
    </div>
  );
}
