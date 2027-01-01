import { HeadContent, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { Shell } from "~/components/shell";
import { WorkspaceProvider } from "~/components/workspace";

import appCss from "~/styles/app.css?url";

import site from "../../site.json";

const SITE = "https://northline-narrative-online.onrender.com";
const TITLE = "Northline Narrative Online — Deadline, fleet and staff document tracker";
const ABOUT =
  "Keep licence renewals, staff documents, invoices and team tasks in one place. For South African people and businesses, from R1500 a month.";
// Tells search engines what the business is and how to reach it.
const BUSINESS = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: site.businessName,
  url: SITE,
  email: site.supportEmail,
  telephone: "+27 76 029 1119",
  address: {
    "@type": "PostalAddress",
    streetAddress: "3 Anemoon Way",
    addressLocality: "Vryheid",
    addressRegion: "KwaZulu-Natal",
    addressCountry: "ZA",
  },
};

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: TITLE },
      { name: "description", content: ABOUT },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: site.businessName },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: ABOUT },
      { property: "og:url", content: SITE },
      { property: "og:locale", content: "en_ZA" },
      { name: "theme-color", content: "#050506" },
    ],
    // Ad review refuses a site with no favicon, so every site starts with one.
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/icon-192.png" },
    ],
    scripts: [{ type: "application/ld+json", children: JSON.stringify(BUSINESS) }],
  }),
  notFoundComponent: () => <div>Page not found</div>,
  component: RootComponent,
});

function RootComponent() {
  return (
    <RootDocument>
      <WorkspaceProvider>
        <Shell>
          <Outlet />
        </Shell>
      </WorkspaceProvider>
    </RootDocument>
  );
}

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
