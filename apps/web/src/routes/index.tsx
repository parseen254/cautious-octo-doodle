import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  // Example query - will be replaced with real data
  const chats = useQuery(api.chats.list);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <h1 className="text-2xl font-bold text-gray-900">
            TanStack + Convex Chat
          </h1>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-lg bg-white p-6 shadow">
          <h2 className="mb-4 text-lg font-semibold">Welcome!</h2>
          <p className="text-gray-600">
            This is a real-time chat application built with:
          </p>
          <ul className="mt-4 list-inside list-disc space-y-2 text-gray-600">
            <li>TanStack Start (SSR + File-based routing)</li>
            <li>Convex (Self-hosted with PostgreSQL)</li>
            <li>Better Auth (Email/Password authentication)</li>
            <li>Tailwind CSS (Styling)</li>
          </ul>

          <div className="mt-6">
            <p className="text-sm text-gray-500">
              {chats === undefined
                ? "Loading chats..."
                : `You have ${chats.length} chat(s)`}
            </p>
          </div>

          <div className="mt-6 flex gap-4">
            <a
              href="/auth/login"
              className="rounded-md bg-primary-600 px-4 py-2 text-white hover:bg-primary-700"
            >
              Sign In
            </a>
            <a
              href="/auth/signup"
              className="rounded-md border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50"
            >
              Sign Up
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
