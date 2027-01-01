import { createFileRoute } from "@tanstack/react-router";

import { BusinessDetails, LegalLinks } from "~/components/legal";

import site from "../../site.json";

export const Route = createFileRoute("/contact")({
  head: () => ({ meta: [{ title: "Contact and support — Northline Narrative" }] }),
  component: Contact,
});

function Contact() {
  return (
    <div className="view">
      <div>
        <h1>Contact &amp; support</h1>
        <p className="sub">Questions about your workspace or subscription.</p>
      </div>
      <section className="card">
        <p>
          Email us at{" "}
          <a className="more" href={`mailto:${site.supportEmail}`}>
            {site.supportEmail}
          </a>
        </p>
        <p>
          Call us on{" "}
          <a className="more" href={`tel:+27${site.supportPhone.replace(/\D/g, "").slice(1)}`}>
            {site.supportPhone}
          </a>
        </p>
        <p>
          Or call {site.partnerName} on{" "}
          <a className="more" href={`tel:+27${site.partnerPhone.replace(/\D/g, "").slice(1)}`}>
            {site.partnerPhone}
          </a>
        </p>
      </section>
      <section className="card prose">
        <h2>Business details</h2>
        <BusinessDetails />
      </section>
      <LegalLinks label="Legal, end of page" />
    </div>
  );
}
