import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { useWorkspace } from "~/components/workspace";
import { fmtLong, fromISO } from "~/lib/demo";

export const Route = createFileRoute("/account")({
  component: AccountPage,
});

function AccountPage() {
  const { account, signIn, signOut } = useWorkspace();
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(await signIn(mode, email, password));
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
                ? `Subscription active until ${fmtLong(fromISO(account.paidUntil)!)}.`
                : "No active subscription."}
            </p>
            {!account.paidUntil && (
              <Link to="/subscription" className="more">
                View subscription ↗
              </Link>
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
    </div>
  );
}
