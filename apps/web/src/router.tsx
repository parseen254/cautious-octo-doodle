import { createRouter } from "@tanstack/react-router";
import { QueryClient, notifyManager } from "@tanstack/react-query";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { ConvexQueryClient } from "@convex-dev/react-query";
import { routeTree } from "./routeTree.gen";

/**
 * Creates the router with full SSR query integration
 * Uses ConvexQueryClient with expectAuth: true for proper auth hydration
 * @see https://labs.convex.dev/better-auth/framework-guides/tanstack-start
 */
export function getRouter() {
  // Enable RAF scheduling on client for better performance
  if (typeof document !== "undefined") {
    notifyManager.setScheduler(window.requestAnimationFrame);
  }

  const convexUrl = (import.meta as unknown as { env: Record<string, string> })
    .env.VITE_CONVEX_URL;
  if (!convexUrl) {
    throw new Error("VITE_CONVEX_URL is not set");
  }

  // Create ConvexQueryClient with expectAuth to prevent unauthenticated runs
  const convexQueryClient = new ConvexQueryClient(convexUrl, {
    expectAuth: true,
  });

  // Create QueryClient with Convex-specific settings
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        queryKeyHashFn: convexQueryClient.hashFn(),
        queryFn: convexQueryClient.queryFn(),
      },
    },
  });

  // Connect the two clients
  convexQueryClient.connect(queryClient);

  const router = createRouter({
    routeTree,
    defaultPreload: "intent",
    context: { queryClient, convexQueryClient },
    scrollRestoration: true,
    defaultErrorComponent: ({ error }) => (
      <div className="p-4 text-red-500">
        <p>Error: {error.message}</p>
        <pre className="text-xs mt-2">{error.stack}</pre>
      </div>
    ),
    defaultNotFoundComponent: () => (
      <div className="p-4">
        <h1 className="text-xl font-bold">404 - Not Found</h1>
        <p>The page you're looking for doesn't exist.</p>
      </div>
    ),
  });

  // Enable SSR query integration
  setupRouterSsrQueryIntegration({
    router,
    queryClient,
  });

  return router;
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
