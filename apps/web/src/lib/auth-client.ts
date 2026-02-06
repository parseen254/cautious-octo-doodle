import { createAuthClient } from "better-auth/react";
import { convexClient } from "@convex-dev/better-auth/client/plugins";
// import { twoFactorClient } from "better-auth/client/plugins"; // Uncomment when ready for 2FA

const siteUrl = import.meta.env.VITE_SITE_URL || "http://localhost:3000";

/**
 * Better Auth client for frontend use
 * Provides hooks: useSession, signIn, signUp, signOut, etc.
 */
export const authClient = createAuthClient({
  baseURL: siteUrl,
  plugins: [
    convexClient(),
    // twoFactorClient(), // Uncomment when ready for 2FA
  ],
});

// Export commonly used hooks and methods
export const {
  useSession,
  signIn,
  signUp,
  signOut,
  getSession,
  // twoFactor, // Uncomment when ready for 2FA
} = authClient;
