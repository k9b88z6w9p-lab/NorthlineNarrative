import { createFileRoute, Link } from "@tanstack/react-router";

import { LegalPage } from "~/components/legal";

export const Route = createFileRoute("/refunds")({
  head: () => ({ meta: [{ title: "Refund policy — Northline Narrative" }] }),
  component: RefundsPage,
});

function RefundsPage() {
  return (
    <LegalPage title="Refund policy">
      <h2>Your first 7 days</h2>
      <p>
        Ask within 7 days of your first payment and we will refund it in full. You do not need to give a
        reason.
      </p>
      <h2>After that</h2>
      <p>
        You can stop at any time by not paying for the next month. Your access continues to the end of
        the period you paid for. We do not refund part of a month, except where the law requires it or
        where we fail to provide the service, in which case we refund the unused part.
      </p>
      <h2>Payment mistakes</h2>
      <p>Duplicate or incorrect charges are refunded.</p>
      <h2>How to ask</h2>
      <p>
        <Link to="/contact">Contact us</Link> with your account email and payment date. Approved refunds
        are paid within 30 days, to the method you paid with where possible.
      </p>
      <p>This policy adds to, and does not reduce, your rights under South African law.</p>
    </LegalPage>
  );
}
