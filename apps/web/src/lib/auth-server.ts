import { convexBetterAuthReactStart } from "@convex-dev/better-auth/react-start";

const convexUrl = process.env.VITE_CONVEX_URL || "http://localhost:3210";
const convexSiteUrl = process.env.VITE_CONVEX_SITE_URL || "http://localhost:3211";

/**
 * Server-side auth utilities for TanStack Start
 * Use these in loaders and server functions
 */
export const {
  handler,
  getToken,
  fetchAuthQuery,
  fetchAuthMutation,
  fetchAuthAction,
} = convexBetterAuthReactStart({
  convexUrl,
  convexSiteUrl,
});
