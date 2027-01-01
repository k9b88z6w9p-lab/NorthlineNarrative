import { createFileRoute, Link } from "@tanstack/react-router";

import { BusinessDetails, LegalPage } from "~/components/legal";

export const Route = createFileRoute("/terms")({
  head: () => ({ meta: [{ title: "Terms and conditions — Northline Narrative" }] }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <LegalPage title="Terms and conditions">
      <h2>Who we are</h2>
      <BusinessDetails />
      <h2>The service</h2>
      <p>
        Northline Narrative is an online tool for recording obligations, fleet dates, staff document
        dates, money in and out, and team tasks, with reminders shown on the site. Email reminders are
        currently on hold. By using it you accept these terms.
      </p>
      <h2>Reminders are an aid only</h2>
      <p>
        You remain responsible for your deadlines and for the dates you enter. Reminders can be delayed,
        filtered as spam or fail. The service is not legal, tax or accounting advice, and it does not
        file or pay anything for you.
      </p>
      <h2>Price and payment</h2>
      <ul>
        <li>Personal plan: R1500 per month, for one person.</li>
        <li>
          Business plans, each for one business, counting the account owner: R4000 per month for up to 250 people,
          R7000 for up to 500, and R10 000 for up to 1000.
        </li>
        <li>Billed monthly on the date you join; if you join on the 29th to 31st, on the 28th.</li>
        <li>Payment is made through Yoco. You are not charged automatically.</li>
        <li>You have 3 days’ grace. After that, paid features may stop until you pay.</li>
        <li>We activate your account after confirming your payment.</li>
        <li>We will give you at least 30 days’ notice of a price change.</li>
      </ul>
      <h2>Free trial</h2>
      <p>
        Each new personal user may have one free trial of 4 days, counting the day it starts. No card
        is needed and nothing is charged when it ends. After it, you can still see your items, but you
        need a subscription to add or update them.
      </p>
      <h2>Business teams</h2>
      <p>
        The account owner controls the staff code and who is on the team, and is responsible for how
        staff use it. Everyone on the team can see, add and update the calendar, fleet and team tasks. Only the
        owner can see staff documents and money. Staff lose the
        ability to make changes if the business subscription lapses.
      </p>
      <h2>Money records</h2>
      <p>
        The money tool records what you enter and adds it up. It is not accounting, tax or payroll
        software or advice. Check figures with your accountant and keep the records the law requires.
      </p>
      <h2>Information about your staff and others</h2>
      <p>
        You decide what you record about other people and must have a lawful reason to do so and tell
        them. We process it only to provide the service and on your instructions, keep it
        confidential, protect it with reasonable security measures, and tell you without delay if we
        have reason to believe it was accessed without permission. Do not enter ID numbers, medical
        details or other sensitive information.
      </p>
      <h2>Cancelling and refunds</h2>
      <p>
        You may stop at any time by not paying for another month. See the <Link to="/refunds">Refund policy</Link>.
      </p>
      <h2>Your account</h2>
      <p>
        You must be 18 or older. Keep your password private and do not misuse, disrupt or copy the
        service, or enter unlawful content. We may suspend an account that does.
      </p>
      <h2>Availability and liability</h2>
      <p>
        We work to keep the service available and to fix faults quickly, but cannot promise it will be
        uninterrupted or error free. As far as the law allows, we are not liable for indirect losses or
        missed deadlines, and our total liability is limited to what you paid in the previous 3 months.
        Nothing here limits liability for gross negligence or intentional wrongdoing, or removes any
        right you have under the Consumer Protection Act, the Electronic Communications and Transactions
        Act or other law.
      </p>
      <h2>Changes, disputes and law</h2>
      <p>
        We will post changes here and tell subscribers about important ones. Contact us first about any
        complaint. South African law applies.
      </p>
    </LegalPage>
  );
}
