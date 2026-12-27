import { createFileRoute } from "@tanstack/react-router";

import { BusinessDetails, LegalPage } from "~/components/legal";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [{ title: "Privacy policy — Northline Narrative" }] }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy">
      <p>
        This explains how we handle personal information under the Protection of Personal Information
        Act 4 of 2013 (POPIA).
      </p>
      <h2>Who is responsible</h2>
      <BusinessDetails />
      <h2>What we collect and why</h2>
      <ul>
        <li>Account: your email address and password, to sign you in. The password is stored in scrambled (hashed) form by our sign-in provider.</li>
        <li>Your lists: what you type into the calendar, fleet, staff documents, money and team tasks, such as names, vehicle details, amounts and dates, to show and remind you about them.</li>
        <li>Subscription: your plan, the date you are paid up to, any free trial, and any team you belong to.</li>
        <li>Consent: what you agreed to and when.</li>
        <li>Technical: IP address, browser type and server logs, for security and fault finding.</li>
        <li>Messages: what you send us by email or phone.</li>
      </ul>
      <p>
        Only collect what is needed: please do not enter ID numbers, bank details, health information or
        other sensitive or children’s information. If you name another person as an owner, make sure
        they know.
      </p>
      <h2>Why we are allowed to</h2>
      <p>
        To provide the service you asked for, to meet legal duties, for our legitimate interest in
        keeping the site secure, and with your consent for email reminders.
      </p>
      <p>
        You do not have to give us information, but without an email address and password you cannot
        have an account or a subscription.
      </p>
      <h2>Who we share it with</h2>
      <p>We do not sell personal information. These providers process it for us:</p>
      <ul>
        <li>Render (website hosting, Germany)</li>
        <li>Neon (database and sign-in, Germany)</li>
        <li>Google Gmail (sends reminder emails and receives your messages; servers in several countries)</li>
        <li>Yoco (payments, South Africa). You enter card details on Yoco’s page; we never receive them.</li>
      </ul>
      <p>
        Some of this is stored or processed outside South Africa. We use providers that are bound to
        protect it. We may also disclose information when the law requires it.
      </p>
      <p>
        On a business plan, everyone on the team can see the calendar, fleet and team tasks, including names (staff documents and money are for the owner only), and
        the account owner can see each team member’s email address.
      </p>
      <h2>How long we keep it</h2>
      <p>
        Your list and account are kept until you delete items or ask us to delete your account. We keep
        payment records as long as tax and accounting laws require.
      </p>
      <h2>Your rights</h2>
      <p>
        You may ask to see, correct or delete your information, object to its use, or withdraw consent.
        Email us using the address above. You can also complain to the Information Regulator (South
        Africa) at POPIAComplaints@inforegulator.org.za or inforegulator.org.za.
      </p>
      <h2>Security</h2>
      <p>
        We use encrypted connections and limit access to information. No system is completely secure.
        If your information is compromised, we will tell you and the Information Regulator as the law
        requires.
      </p>
    </LegalPage>
  );
}
