import { createFileRoute, Link } from "@tanstack/react-router";

import { Icon } from "~/components/icons";
import { PRICE } from "~/components/shell";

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
  return (
    <div className="view">
      <div>
        <p className="eyebrow">A commitment to consistency</p>
        <h1>One subscription. No alternatives.</h1>
        <p className="sub">
          Northline Narrative Online has one mandatory plan: {PRICE} every month.
        </p>
      </div>
      <div className="plan">
        <section className="card main">
          <div className="planhead">
            <p className="eyebrow lime">Northline commitment</p>
            <span className="pill">Preview</span>
          </div>
          <p className="price">
            {PRICE} <small>/ month</small>
          </p>
          <p>A constant subscription fee. A clear line of accountability.</p>
          <ul className="ticks">
            {FEATURES.map((f) => (
              <li key={f}>
                <Icon name="tick" />
                {f}
              </li>
            ))}
          </ul>
          <button type="button" className="btn wide" disabled>
            <Icon name="card" />
            Preview subscription active
          </button>
          <p className="small">
            Demo checkout. No charge or recurring payment is created.
            <br />
            Real payment processing is not connected.
          </p>
        </section>
        <section className="card">
          <Icon name="shield" />
          <h3>Your obligations come first.</h3>
          <p>
            No free tier. No plan selection. The service is offered exclusively at {PRICE} per month.
            This preview lets you explore the obligation workflow before live billing is connected.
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
