import { ConvexReactClient } from "convex/react";

const convexUrl = import.meta.env.VITE_CONVEX_URL as string;

if (!convexUrl) {
  throw new Error("VITE_CONVEX_URL is not set");
}

/**
 * Convex React client instance
 * Used by ConvexQueryClient in router.tsx for SSR integration
 */
export const convex = new ConvexReactClient(convexUrl);
