import { Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { useWorkspace } from "~/components/workspace";

import site from "../../site.json";

export type AuthMode = "signin" | "signup";

export function AuthForm({ mode, setMode }: { mode: AuthMode; setMode: (mode: AuthMode) => void }) {
  const { signIn, account } = useWorkspace();
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [reminders, setOptIn] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const problem = await signIn(mode, email, password, { acceptTerms, reminders });
    // Start the workspace at the top, not wherever the sign-in form sat.
    if (!problem) window.scrollTo(0, 0);
    setError(problem);
    setPassword("");
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="form">
      <h2>{mode === "signup" ? "Create your account" : "Sign in"}</h2>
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
          {account?.emailReminders && (
            <>
              <label className="check">
                <input type="checkbox" checked={reminders} onChange={(e) => setOptIn(e.target.checked)} />
                <span>Optional: email me reminders about my due dates (paid accounts).</span>
              </label>
              <p className="small">Add {site.supportEmail} to your contacts so reminders don’t land in spam.</p>
            </>
          )}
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
  );
}
