import { createFileRoute } from "@tanstack/react-router";

import site from "../../site.json";

export const Route = createFileRoute("/contact")({
  component: Contact,
});

function Contact() {
  return (
    <div className="view">
      <div>
        <p className="eyebrow">We’re here</p>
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
      </section>
    </div>
  );
}
