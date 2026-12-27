import { createFileRoute } from "@tanstack/react-router";

import { LegalPage } from "~/components/legal";

export const Route = createFileRoute("/cookies")({
  head: () => ({ meta: [{ title: "Cookie policy — Northline Narrative" }] }),
  component: CookiesPage,
});

function CookiesPage() {
  return (
    <LegalPage title="Cookie policy">
      <p>
        We use only what is needed to run the site. We use no analytics, advertising or tracking
        cookies, and no embedded third-party content.
      </p>
      <h2>What is stored in your browser</h2>
      <ul>
        <li>cadence_ws (cookie, up to 1 year): finds the list you made without signing in.</li>
        <li>nn_session (cookie, 7 days): keeps you signed in.</li>
        <li>nn_cookie_notice (local storage): remembers that you closed the cookie notice.</li>
      </ul>
      <p>
        You can delete or block these in your browser settings, but then your list may not be found and
        sign-in will not work. Yoco’s payment page is a separate site with its own cookies and policy.
      </p>
    </LegalPage>
  );
}
