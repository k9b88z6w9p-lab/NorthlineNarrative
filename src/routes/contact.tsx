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
        {site.supportEmail ? (
          <p>
            Email us at{" "}
            <a className="more" href={`mailto:${site.supportEmail}`}>
              {site.supportEmail}
            </a>
          </p>
        ) : (
          <p>Support contact details have not been added yet.</p>
        )}
      </section>
    </div>
  );
}
