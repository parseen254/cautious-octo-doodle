import { createFileRoute } from "@tanstack/react-router";
import { handler } from "~/lib/auth-server";

/**
 * Auth API route handler
 * Handles all /api/auth/* requests (login, signup, session, etc.)
 */
export const Route = createFileRoute("/api/auth/$")({
  server: {
    handlers: {
      GET: async ({ request }) => handler(request),
      POST: async ({ request }) => handler(request),
    },
  },
});
