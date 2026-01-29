import { createAPIFileRoute } from "@tanstack/react-start/api";
import { handler } from "~/lib/auth-server";

/**
 * Auth API route handler
 * Handles all /api/auth/* requests (login, signup, session, etc.)
 */
export const Route = createAPIFileRoute("/api/auth/$")({
  GET: ({ request }) => handler(request),
  POST: ({ request }) => handler(request),
});
