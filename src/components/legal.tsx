import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import site from "../../site.json";

/** Only the details that have been filled in are shown. */
export function BusinessDetails() {
  const rows = [
    ["Business name", site.businessName],
    ["Registered or legal name", site.legalName],
    ["Legal status", site.legalStatus],
    ["Registration number", site.registrationNumber],
    ["VAT number", site.vatNumber],
    ["Physical address (also for legal notices)", site.physicalAddress],
    ["Owners or directors", site.officeBearers],
    ["Information Officer", site.informationOfficer],
    ["Email", site.supportEmail],
    ["Telephone", site.supportPhone],
    ["Website", "https://northline-narrative-online.onrender.com"],
  ].filter(([, value]) => value);
  return (
    <dl className="details">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function LegalLinks({ label = "Legal" }: { label?: string }) {
  return (
    <nav aria-label={label} className="legal-links">
      <Link to="/privacy">Privacy</Link>
      <Link to="/terms">Terms</Link>
      <Link to="/refunds">Refunds</Link>
      <Link to="/cookies">Cookies</Link>
    </nav>
  );
}

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="view">
      <div>
        <p className="eyebrow">Legal</p>
        <h1>{title}</h1>
        <p className="sub">Last updated 27 December 2026</p>
      </div>
      <section className="card prose">{children}</section>
      <LegalLinks label="Legal, end of page" />
    </div>
  );
}
