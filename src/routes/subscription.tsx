import { createFileRoute, Link } from "@tanstack/react-router";

import { Icon } from "~/components/icons";
import { useWorkspace } from "~/components/workspace";
import { fmtLong, fromISO } from "~/lib/demo";
import { payUrl, PLANS, TEAM_SIZE, TRIAL_DAYS, type Plan } from "~/lib/plans";

export const Route = createFileRoute("/subscription")({
  head: () => ({ meta: [{ title: "Subscription — Northline Narrative" }] }),
  component: Subscription,
});

const TOOL_LINES = [
  "Obligation calendar and deadline nudges",
  "Fleet: licences, roadworthy tests and services",
  "Staff documents: permits, certificates and leave dates",
  "Money: invoices, bills, income and expenses",
  "Team tasks: who does what, by when",
];

const FEATURES: Record<Plan, string[]> = {
  personal: ["All five tools, for one person", ...TOOL_LINES],
  business: [`All five tools, for up to ${TEAM_SIZE} people`, ...TOOL_LINES, "Each staff member has their own sign-in"],
};

function Subscription() {
  const { account, beginTrial, busy } = useWorkspace();
  if (account?.memberOf)
    return (
      <div className="view">
        <div>
          <p className="eyebrow">Your team</p>
          <h1>Your company handles the subscription.</h1>
          <p className="sub">You share the list of {account.memberOf}.</p>
        </div>
        <Link to="/account" className="more">
          View your account ↗
        </Link>
      </div>
    );
  if (account?.paidUntil && account.plan)
    return (
      <div className="view">
        <div>
          <p className="eyebrow">Thank you</p>
          <h1>Your subscription is active.</h1>
          <p className="sub">
            {PLANS[account.plan].name} plan, paid up to {fmtLong(fromISO(account.paidUntil)!)}.
          </p>
        </div>
        <p>
          <a className="more" href={payUrl(account.plan)} target="_blank" rel="noopener noreferrer">
            Pay next month with Yoco ({PLANS[account.plan].price}) ↗
          </a>
        </p>
        {account.plan === "business" ? (
          <Link to="/account" className="more">
            Add your staff ↗
          </Link>
        ) : (
          <p>
            <a className="more" href={payUrl("business")} target="_blank" rel="noopener noreferrer">
              Move to Business for your staff ({PLANS.business.price}) ↗
            </a>
          </p>
        )}
        <Link to="/contact" className="more">
          Contact Northline ↗
        </Link>
      </div>
    );
  return (
    <div className="view">
      <div>
        <p className="eyebrow">A commitment to consistency</p>
        <h1>Choose your plan.</h1>
        <p className="sub">
          Personal at {PLANS.personal.price} a month, or Business at {PLANS.business.price} a month for your
          whole team.
        </p>
      </div>
      <div className="plan">
        {(["personal", "business"] as const).map((plan) => (
          <section key={plan} className={plan === "business" ? "card main" : "card"}>
            <div className="planhead">
              <h2 className="eyebrow lime">{PLANS[plan].name}</h2>
            </div>
            <p className="price">
              {PLANS[plan].price} <small>/ month</small>
            </p>
            <ul className="ticks">
              {[...FEATURES[plan], ...(account?.emailReminders ? ["Email reminders as due dates get closer"] : [])].map(
                (f) => (
                  <li key={f}>
                    <Icon name="tick" />
                    {f}
                  </li>
                )
              )}
            </ul>
            {plan === "personal" && account?.trialsOffered && !account.trial && (
              <>
                {account.email ? (
                  <button type="button" className="btn wide" disabled={busy} onClick={() => void beginTrial()}>
                    Start {TRIAL_DAYS}-day free trial
                  </button>
                ) : (
                  <Link to="/account" className="btn wide">
                    Sign up for a {TRIAL_DAYS}-day free trial
                  </Link>
                )}
                <p className="small">No card needed. Nothing is charged automatically.</p>
              </>
            )}
            {plan === "personal" && account?.trial && (
              <p role="status">
                {account.trial.active
                  ? `Your free trial runs until ${fmtLong(fromISO(account.trial.until)!)}.`
                  : "Your free trial has ended. Subscribe to keep adding and updating items."}
              </p>
            )}
            {account?.email ? (
              <a className="btn wide" href={payUrl(plan)} target="_blank" rel="noopener noreferrer">
                <Icon name="card" />
                Pay {PLANS[plan].price} with Yoco
              </a>
            ) : (
              <Link to="/account" className="btn wide">
                <Icon name="card" />
                Create your account
              </Link>
            )}
          </section>
        ))}
      </div>
      <p>You pay monthly on the date you join. Join on the 29th to 31st and your date becomes the 28th. You have 3 days’ grace.</p>
      <p className="small">
        By paying you accept the <Link to="/terms">Terms</Link> and <Link to="/refunds">Refund policy</Link>.
      </p>
      <p className="small">
        {account?.email
          ? `On Yoco, enter ${account.email} as your email. We activate your account after confirming the payment. Yoco does not charge you automatically, so pay again each month.`
          : "Create your account first, then pay with the same email."}
      </p>
      <Link to="/contact" className="more">
        Questions? Contact Northline ↗
      </Link>
    </div>
  );
}
