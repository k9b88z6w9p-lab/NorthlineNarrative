import { createFileRoute } from "@tanstack/react-router";

import { ToolPage } from "~/components/tool";

export const Route = createFileRoute("/fleet")({
  head: () => ({ meta: [{ title: "Fleet — Northline Narrative" }] }),
  component: FleetPage,
});

function FleetPage() {
  return <ToolPage key="fleet" kind="fleet" />;
}
