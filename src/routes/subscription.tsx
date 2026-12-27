import { createFileRoute, Link } from "@tanstack/react-router";

import { Icon } from "~/components/icons";
import { PRICE } from "~/components/shell";
import { useWorkspace } from "~/components/workspace";
import { fmtLong, fromISO } from "~/lib/demo";

export const Route = createFileRoute("/subscription")({
  head: () => ({ meta: [{ title: "Subscription — Northline Narrative" }] }),
  component: Subscription,
});

// Yoco's reusable Payment Page. It does not renew by itself; payments are activated by hand.
const PAY_URL = "https://pay.yoco.com/northline-narrative-online?amount=3000.00";

const FEATURES = [
  "A dedicated work and business obligation calendar",
  "Escalating deadline nudges inside your workspace",
  "Obligation tracking and completion history",
];

function Subscription() {
  const { account } = useWorkspace();
  if (account?.paidUntil) {
    return (
      <div className="view">
        <div>
          <p className="eyebrow">Thank you</p>
          <h1>Your subscription is active.</h1>
          <p className="sub">Paid up to {fmtLong(fromISO(account.paidUntil)!)}.</p>
        </div>
        <p>
          <a className="more" href={PAY_URL} target="_blank" rel="noopener noreferrer">
            Pay next month with Yoco ↗
          </a>
        </p>
        <Link to="/contact" className="more">
          Contact Northline ↗
        </Link>
      </div>
    );
  }
  return (
    <div className="view">
      <div>
        <p className="eyebrow">A commitment to consistency</p>
        <h1>One subscription. One price.</h1>
        <p className="sub">
          Northline Narrative Online has one plan: {PRICE} every month.
        </p>
      </div>
      <div className="plan">
        <section className="card main">
          <div className="planhead">
            <p className="eyebrow lime">Northline commitment</p>
          </div>
          <p className="price">
            {PRICE} <small>/ month</small>
          </p>
          <p>A constant subscription fee. A clear line of accountability.</p>
          <p>You pay monthly on the date you join.</p>
          <p>Join on the 29th to 31st and your date becomes the 28th. You have 3 days’ grace.</p>
          <ul className="ticks">
            {[...FEATURES, ...(account?.emailReminders ? ["Email reminders as due dates get closer"] : [])].map((f) => (
              <li key={f}>
                <Icon name="tick" />
                {f}
              </li>
            ))}
          </ul>
          {account?.email ? (
            <a className="btn wide" href={PAY_URL} target="_blank" rel="noopener noreferrer">
              <Icon name="card" />
              Pay {PRICE} with Yoco
            </a>
          ) : (
            <Link to="/account" className="btn wide">
              <Icon name="card" />
              Create your account
            </Link>
          )}
          <p className="small">
            By paying you accept the <Link to="/terms">Terms</Link> and <Link to="/refunds">Refund policy</Link>.
          </p>
          <p className="small">
            {account?.email
              ? `On Yoco, enter ${account.email} as your email. We activate your account after confirming the payment. Yoco does not charge you automatically, so pay again each month.`
              : "Create your account first, then pay with the same email."}
          </p>
        </section>
        <section className="card">
          <Icon name="shield" />
          <h2 className="h3">Your obligations come first.</h2>
          <p>
            One plan at {PRICE} per month, with no plan selection. Payments are made through Yoco.
          </p>
          <hr />
          <p>Questions about your subscription?</p>
          <Link to="/contact" className="more">
            Contact Northline ↗
          </Link>
        </section>
      </div>
    </div>
  );
}
