import { createFileRoute } from "@tanstack/react-router";

import { ToolPage } from "~/components/tool";

export const Route = createFileRoute("/staff-documents")({
  head: () => ({ meta: [{ title: "Staff documents — Northline Narrative" }] }),
  component: StaffDocumentsPage,
});

function StaffDocumentsPage() {
  return <ToolPage key="staffdoc" kind="staffdoc" />;
}
