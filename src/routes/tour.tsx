import { createFileRoute, redirect } from "@tanstack/react-router";

// The tour is now the Overview; old links still land there.
export const Route = createFileRoute("/tour")({
  beforeLoad: () => {
    throw redirect({ to: "/" });
  },
});
