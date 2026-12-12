import { createFileRoute, redirect } from "@tanstack/react-router";

/**
 * Legacy path: send people to the dedicated messenger page (or home with chat open).
 */
export const Route = createFileRoute("/siftah-message")({
  beforeLoad: () => {
    throw redirect({ href: "/messenger?chat=messages", statusCode: 302 });
  },
  component: () => null,
});
