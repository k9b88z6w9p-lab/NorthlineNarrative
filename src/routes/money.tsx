import { createFileRoute } from "@tanstack/react-router";

import { ToolPage } from "~/components/tool";

export const Route = createFileRoute("/money")({
  head: () => ({ meta: [{ title: "Money — Northline Narrative" }] }),
  component: MoneyPage,
});

function MoneyPage() {
  return <ToolPage key="money" kind="money" />;
}
