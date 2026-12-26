import { createFileRoute, Link } from "@tanstack/react-router";

import { Icon } from "~/components/icons";
import { PRICE } from "~/components/shell";
import { useWorkspace } from "~/components/workspace";
import { fmtLong, fromISO } from "~/lib/demo";

export const Route = createFileRoute("/subscription")({
  component: Subscription,
});

const FEATURES = [
  "A dedicated work and business obligation calendar",
  "Escalating deadline nudges inside your workspace",
  "Email obligation nudges (simulated preview)",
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
        <h1>One subscription. No alternatives.</h1>
        <p className="sub">
          Northline Narrative Online has one mandatory plan: {PRICE} every month, paid at the beginning of the month.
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
          <p>Payment is due on the 1st of each month, with 3 days’ grace.</p>
          <p>Joining mid-month? You pay only for the days left in that month, including the day you join.</p>
          <ul className="ticks">
            {FEATURES.map((f) => (
              <li key={f}>
                <Icon name="tick" />
                {f}
              </li>
            ))}
          </ul>
          {account?.email ? (
            <button type="button" className="btn wide" disabled>
              <Icon name="card" />
              Online payment coming soon
            </button>
          ) : (
            <Link to="/account" className="btn wide">
              <Icon name="card" />
              Create your account
            </Link>
          )}
          <p className="small">No payment is taken on this site yet.</p>
        </section>
        <section className="card">
          <Icon name="shield" />
          <h3>Your obligations come first.</h3>
          <p>
            No free tier. No plan selection. The service is offered exclusively at {PRICE} per month.
            Online billing is being set up.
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
