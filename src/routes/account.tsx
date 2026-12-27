import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { Team } from "~/components/team";
import { useWorkspace } from "~/components/workspace";
import { fmtLong, fromISO } from "~/lib/demo";
import { PLANS } from "~/lib/plans";

import site from "../../site.json";

export const Route = createFileRoute("/account")({
  head: () => ({ meta: [{ title: "Account — Northline Narrative" }] }),
  component: AccountPage,
});

function AccountPage() {
  const { account, signIn, signOut, setReminders, busy: saving, saveError } = useWorkspace();
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [reminders, setOptIn] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(await signIn(mode, email, password, { acceptTerms, reminders }));
    setPassword("");
    setBusy(false);
  }

  const heading = account?.email ? "My account" : mode === "signup" ? "Create your account" : "Sign in";
  return (
    <div className="view">
      <div>
        <p className="eyebrow">Account</p>
        <h1>{heading}</h1>
        <p className="sub">Your list follows your account to any device.</p>
      </div>
      <section className="card account">
        {!account ? (
          <p className="muted">Loading…</p>
        ) : account.email ? (
          <>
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
                View subscription ↗
              </Link>
            )}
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
            {saveError && (
              <p role="alert" className="error">
                {saveError}
              </p>
            )}
            <button type="button" className="ghost" onClick={() => void signOut()}>
              Sign out
            </button>
          </>
        ) : !account.signInAvailable ? (
          <p>Sign-in is not available yet.</p>
        ) : (
          <form onSubmit={submit} className="form">
            <label>
              Email
              <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label>
              Password (at least 8 characters)
              <input
                type="password"
                required
                minLength={8}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            {mode === "signup" && (
              <fieldset className="consent">
                <legend className="sr-only">Your consent</legend>
                <label className="check">
                  <input type="checkbox" required checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} />
                  <span>
                    I am 18 or older, I accept the <Link to="/terms">Terms</Link> and I have read the{" "}
                    <Link to="/privacy">Privacy policy</Link>.
                  </span>
                </label>
                <label className="check">
                  <input type="checkbox" checked={reminders} onChange={(e) => setOptIn(e.target.checked)} />
                  <span>Optional: email me reminders about my due dates (paid accounts).</span>
                </label>
                <p className="small">Add {site.supportEmail} to your contacts so reminders don’t land in spam.</p>
              </fieldset>
            )}
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            <button type="submit" className="btn" disabled={busy}>
              {mode === "signup" ? "Create account" : "Sign in"}
            </button>
            <button
              type="button"
              className="link"
              onClick={() => {
                setMode(mode === "signup" ? "signin" : "signup");
                setError(null);
              }}
            >
              {mode === "signup" ? "I already have an account" : "Create a new account"}
            </button>
          </form>
        )}
      </section>
      <Team />
    </div>
  );
}
