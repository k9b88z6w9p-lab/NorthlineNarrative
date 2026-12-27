import { createFileRoute } from "@tanstack/react-router";

import { ToolPage } from "~/components/tool";

export const Route = createFileRoute("/tasks")({
  head: () => ({ meta: [{ title: "Team tasks — Northline Narrative" }] }),
  component: TasksPage,
});

function TasksPage() {
  return <ToolPage key="task" kind="task" />;
}
