/** What people see before they sign in: the sign-in screen, prices, contact and policies. */
import { Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";

import { AuthForm, type AuthMode } from "~/components/auth-form";
import { still } from "~/components/fx";
import { Icon } from "~/components/icons";
import { LegalLinks } from "~/components/legal";
import { useWorkspace } from "~/components/workspace";
import { today } from "~/lib/demo";
import { PLANS, TEAM_SIZE, TRIAL_DAYS } from "~/lib/plans";

/** Pages that need an account. Everything else stays open. */
export const PRIVATE_PATHS = ["/", "/calendar", "/fleet", "/staff-documents", "/money", "/tasks", "/account"];

export function Front({ path, children }: { path: string; children: ReactNode }) {
  return (
    <div className="front">
      <a className="skip" href="#content">
        Skip to content
      </a>
      <header className="fronttop">
        <Link to="/" className="brand">
          <span className="logo">
            <Icon name="mount" />
          </span>
          <span>
            Northline
            <br />
            Narrative<small>Online</small>
          </span>
        </Link>
        <nav aria-label="Main">
          <Link to="/subscription">Prices</Link>
          <Link to="/contact">Contact</Link>
          <Link to="/">Sign in</Link>
        </nav>
      </header>
      <main id="content" tabIndex={-1}>
        {PRIVATE_PATHS.includes(path) ? <SignInScreen /> : children}
      </main>
      <footer className="frontfoot">
        <LegalLinks />
        <p className="copy">© {today().getFullYear()} Northline Narrative Online</p>
      </footer>
    </div>
  );
}

// Made-up rows, so visitors can see what the list looks like before they join.
const EXAMPLE = [
  { day: 3, title: "Delivery bakkie licence disc", tool: "Fleet", when: "in 3 days" },
  { day: 9, title: "Invoice to Example Traders", tool: "Money", when: "in 9 days" },
  { day: 17, title: "Forklift operator certificate", tool: "Staff documents", when: "in 17 days" },
  { day: 26, title: "Office lease renewal", tool: "Obligation calendar", when: "in 26 days" },
];

const TOOLS = [
  { name: "Obligation calendar", text: "Every date you have committed to, in one list and on one calendar." },
  { name: "Fleet", text: "Licence discs, roadworthy tests, services and permits for your vehicles." },
  { name: "Staff documents", text: "Permits, certificates, contracts and leave dates." },
  { name: "Money", text: "Invoices, bills, income and expenses, with totals in rand." },
  { name: "Team tasks", text: "Who must do what, and by when." },
];

function SignInScreen() {
  const { account, saveError } = useWorkspace();
  const [mode, setMode] = useState<AuthMode>("signin");
  const join = () => {
    setMode("signup");
    document.getElementById("account-card")?.scrollIntoView({ behavior: still() ? "auto" : "smooth", block: "center" });
  };
  return (
    <div className="landing">
      <div className="signin">
        <div>
          <h1>
            Every obligation.
            <br />
            Accounted for.
          </h1>
          <p className="lead">
            Licences, invoices, staff papers and tasks in one place, for South African people and businesses.
          </p>
          <p className="price-line">
            From {PLANS.personal.price} a month. Personal plans start with a {TRIAL_DAYS}-day free trial, no card
            needed.
          </p>
        </div>
        <section className="card account" id="account-card" aria-label="Your account">
          {account ? (
            account.signInAvailable ? (
              <AuthForm mode={mode} setMode={setMode} />
            ) : (
              <p>Sign-in is not available yet.</p>
            )
          ) : saveError ? (
            <p role="alert" className="error">
              We could not load the sign-in form. Please refresh the page.
            </p>
          ) : (
            <p className="muted">Loading…</p>
          )}
        </section>
      </div>

      <figure className="preview">
        <div className="horizon" aria-hidden="true">
          {EXAMPLE.map((e) => (
            <i key={e.day} style={{ left: `${(e.day / 30) * 100}%` }} />
          ))}
          <span>Today</span>
          <span>30 days</span>
        </div>
        <ul>
          {EXAMPLE.map((e) => (
            <li key={e.title}>
              <strong>{e.title}</strong>
              <span>{e.tool}</span>
              <b>{e.when}</b>
            </li>
          ))}
        </ul>
        <figcaption>An example with made-up entries.</figcaption>
      </figure>

      <section className="band" aria-labelledby="tools-h">
        <h2 id="tools-h">Five tools, one sign-in</h2>
        <dl className="toollist">
          {TOOLS.map((t) => (
            <div key={t.name}>
              <dt>{t.name}</dt>
              <dd>{t.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="band" aria-labelledby="price-h">
        <h2 id="price-h">Two plans</h2>
        <div className="prices">
          <div>
            <h3>Personal</h3>
            <p className="amount">
              {PLANS.personal.price} <small>a month</small>
            </p>
            <p>One person, all five tools. Free for the first {TRIAL_DAYS} days.</p>
            <button type="button" className="btn" onClick={join}>
              Start free trial
            </button>
          </div>
          <div>
            <h3>Business</h3>
            <p className="amount">
              {PLANS.business.price} <small>a month</small>
            </p>
            <p>One company, up to {TEAM_SIZE} people including the owner.</p>
            <button type="button" className="ghost" onClick={join}>
              Create an account
            </button>
          </div>
        </div>
        <p className="small">
          <Link to="/subscription">Payment and plan details</Link>
        </p>
      </section>
    </div>
  );
}
