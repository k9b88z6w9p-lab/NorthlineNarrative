import { Link, useLocation } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";

import { CookieNotice } from "~/components/cookie-notice";
import { Dialogs } from "~/components/dialogs";
import { DoneCheck } from "~/components/done-check";
import { Front } from "~/components/front";
import { Toaster } from "~/components/fx";
import { Icon } from "~/components/icons";
import { Reveal } from "~/components/reveal";
import { PLANS, TEAM_SIZE } from "~/lib/plans";
import { LegalLinks } from "~/components/legal";
import { Warp } from "~/components/warp";
import { useWorkspace } from "~/components/workspace";
import { today } from "~/lib/demo";
import { buildFeed } from "~/lib/engine";


const NAV = [
  { to: "/", label: "Overview", icon: "grid" },
  { to: "/calendar", label: "Obligation calendar", icon: "cal" },
  { to: "/fleet", label: "Fleet", icon: "truck" },
  { to: "/staff-documents", label: "Staff documents", icon: "doc" },
  { to: "/money", label: "Money", icon: "money" },
  { to: "/tasks", label: "Team tasks", icon: "layers" },
  { to: "/subscription", label: "Subscription", icon: "card" },
] as const;

/** The pages a phone user reaches for most, within thumb's reach. */
const DOCK = [
  { to: "/", short: "Overview", icon: "grid" },
  { to: "/calendar", short: "Calendar", icon: "cal" },
  { to: "/money", short: "Money", icon: "money" },
  { to: "/tasks", short: "Tasks", icon: "layers" },
] as const;

const TITLES: Record<string, string> = {
  "/": "Overview",
  "/calendar": "Obligation calendar",
  "/fleet": "Fleet",
  "/staff-documents": "Staff documents",
  "/money": "Money",
  "/tasks": "Team tasks",
  "/subscription": "Subscription",
  "/contact": "Contact & support",
  "/account": "Account",
  "/privacy": "Privacy policy",
  "/terms": "Terms",
  "/refunds": "Refunds",
  "/cookies": "Cookies",
};

export function Shell({ children }: { children: ReactNode }) {
  const [menu, setMenu] = useState(false);
  const path = useLocation({ select: (l) => l.pathname });
  const { items, responses, setDialog, saveError, dialog, account, reveal, endReveal } = useWorkspace();
  const initials = account?.email?.slice(0, 2).toUpperCase();
  const nudges = buildFeed(items, responses).filter((n) => n.state !== "done").length;
  const close = () => setMenu(false);

  // Sign-in is the front door: the workspace only appears once someone is signed in.
  if (!account?.email) {
    return (
      <>
        <Front path={path}>{children}</Front>
        <CookieNotice />
      </>
    );
  }

  return (
    <div onKeyDown={(e) => e.key === "Escape" && close()}>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <aside aria-label="Sidebar" className={menu ? "side open" : "side"}>
        <Link to="/" className="brand" onClick={close}>
          <span className="logo">
            <Icon name="mount" />
          </span>
          <span>
            Northline
            <br />
            Narrative<small>Online</small>
          </span>
        </Link>
        <p className="label">Your workspace</p>
        <nav aria-label="Main">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className="navlink" activeOptions={{ exact: true }} onClick={close}>
              <Icon name={n.icon} />
              {n.label}
            </Link>
          ))}
        </nav>
        {/* Subscribers don't need to be sold the plan. */}
        {!account.paidUntil && (
          <div className="promo">
            <p className="kick">Personal or business.</p>
            <p className="num">
              {PLANS.personal.price} <small>/ month</small>
            </p>
            <p>
              Business, up to {TEAM_SIZE} people:
              <br />
              {PLANS.business.price} / month.
            </p>
            <Link to="/subscription" onClick={close}>
              View subscription
            </Link>
          </div>
        )}
        <Link to="/account" className="navlink" onClick={close}>
          <Icon name="shield" />
          My account
        </Link>
        <Link to="/contact" className="navlink" onClick={close}>
          <Icon name="help" />
          Contact &amp; support
        </Link>
        <LegalLinks />
        <p className="copy">© {today().getFullYear()} Northline Narrative Online</p>
      </aside>
      {menu && <button type="button" className="scrim" aria-label="Close the menu" onClick={close} />}
      <div className="wrap">
        <header className="top">
          <button
            type="button"
            className="menu"
            aria-label="Open the menu"
            aria-expanded={menu}
            onClick={() => setMenu(true)}
          >
            <Icon name="menu" />
          </button>
          <p className="crumb">
            Workspace <span>/</span> <b>{TITLES[path] ?? "Page"}</b>
          </p>
          <button
            type="button"
            className="bell"
            aria-label={`Nudges: ${nudges} active`}
            onClick={() => setDialog({ kind: "feed" })}
          >
            <Icon name="bell" />
            {nudges > 0 && <i />}
          </button>
          <Link to="/account" className="chip">
            <span>{initials}</span>
            My workspace
          </Link>
        </header>
        <main id="content" tabIndex={-1}>
          {saveError && !dialog && (
            <p role="alert" className="error banner">
              {saveError}
            </p>
          )}
          {children}
        </main>
      </div>
      <nav className="dock" aria-label="Shortcuts">
        {DOCK.map((n) => (
          <Link key={n.to} to={n.to} activeOptions={{ exact: true }}>
            <Icon name={n.icon} />
            {n.short}
          </Link>
        ))}
      </nav>
      <Dialogs />
      <CookieNotice />
      <DoneCheck />
      <Warp />
      <Toaster />
      {reveal && <Reveal done={endReveal} />}
    </div>
  );
}
