import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  useRouteContext,
} from "@tanstack/react-router";
import type { ReactNode } from "react";
import { createServerFn } from "@tanstack/react-start";
import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react";
import type { ConvexQueryClient } from "@convex-dev/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { authClient } from "~/lib/auth-client";
import { getToken } from "~/lib/auth-server";
import "~/styles/globals.css";

/**
 * Server function to fetch the auth token from cookies
 * This runs on the server and returns the JWT token
 * @see https://labs.convex.dev/better-auth/framework-guides/tanstack-start
 */
const getAuth = createServerFn({ method: "GET" }).handler(async () => {
  return await getToken();
});

/**
 * Root route with context for SSR query integration
 * Uses createRootRouteWithContext to receive queryClient and convexQueryClient
 */
export const Route = createRootRouteWithContext<{
  queryClient: QueryClient;
  convexQueryClient: ConvexQueryClient;
}>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "TanStack + Convex Chat" },
    ],
  }),
  /**
   * Fetch auth token before loading any route
   * Sets auth on serverHttpClient for SSR authenticated queries
   */
  beforeLoad: async (ctx) => {
    const token = await getAuth();

    // Set auth token on server HTTP client for SSR queries
    if (token) {
      ctx.context.convexQueryClient.serverHttpClient?.setAuth(token);
    }

    return {
      isAuthenticated: !!token,
      token,
    };
  },
  component: RootComponent,
});

function RootComponent() {
  // Get context with queryClient and convexQueryClient from router
  const context = useRouteContext({ from: Route.id });

  return (
    <ConvexBetterAuthProvider
      client={context.convexQueryClient.convexClient}
      authClient={authClient}
      initialToken={context.token}
    >
      <RootDocument>
        <Outlet />
      </RootDocument>
    </ConvexBetterAuthProvider>
  );
}

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
