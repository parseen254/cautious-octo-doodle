import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/goodbye")({
  component: GoodbyePage,
});

function GoodbyePage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="max-w-md text-center space-y-6">
        <div className="w-20 h-20 mx-auto rounded-full bg-[hsl(var(--signal-blue)/.1)] flex items-center justify-center">
          <svg
            className="w-10 h-10 text-[hsl(var(--signal-blue))]"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 13l4 4L19 7"
            />
          </svg>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold">Account Deleted</h1>
          <p className="text-muted-foreground">
            Your account has been deleted. All associated data has been permanently deleted.
          </p>
        </div>

        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Thank you for using our service. We're sorry to see you go.
          </p>
          <p className="text-sm text-muted-foreground">
            If you change your mind, you can always create a new account.
          </p>
        </div>

        <Link to="/" className="btn-primary inline-block">
          Return to Home
        </Link>
      </div>
    </div>
  );
}
