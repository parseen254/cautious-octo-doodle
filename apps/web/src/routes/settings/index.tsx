import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { useState } from "react";
import { authClient } from "../../lib/auth-client";

export const Route = createFileRoute("/settings/")({
  component: SettingsPage,
  beforeLoad: async ({ context }) => {
    if (!context.isAuthenticated) {
      throw redirect({ to: "/auth/login" });
    }
  },
});

type Tab = "profile" | "security" | "privacy" | "account";

function SettingsPage() {
  const { data: session } = authClient.useSession();
  const [activeTab, setActiveTab] = useState<Tab>("profile");
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleDeleteAccount = async () => {
    setDeleteError(null);
    setIsDeleting(true);
    try {
      await authClient.deleteUser({
        callbackURL: "/goodbye",
      });
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "Failed to delete account");
      setIsDeleting(false);
    }
  };

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    {
      id: "profile",
      label: "Profile",
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
      ),
    },
    {
      id: "security",
      label: "Security",
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
      ),
    },
    {
      id: "privacy",
      label: "Privacy",
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
      ),
    },
    {
      id: "account",
      label: "Account",
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link to="/chat" className="btn-icon" aria-label="Back to chat">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <h1 className="text-xl font-bold">Settings</h1>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="flex flex-col md:flex-row gap-6">
          {/* Sidebar */}
          <nav className="md:w-56 flex-shrink-0">
            <ul className="space-y-1">
              {tabs.map((tab) => (
                <li key={tab.id}>
                  <button
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                      activeTab === tab.id
                        ? "bg-accent text-[hsl(var(--signal-blue))]"
                        : "hover:bg-secondary"
                    }`}
                  >
                    {tab.icon}
                    {tab.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          {/* Content */}
          <div className="flex-1">
            {activeTab === "profile" && (
              <div className="card p-6 space-y-6">
                <h2 className="text-lg font-semibold">Profile</h2>
                
                <div className="flex items-center gap-4">
                  <div className="avatar avatar-blue w-16 h-16 text-xl">
                    {session?.user?.name?.charAt(0).toUpperCase() || "U"}
                  </div>
                  <div>
                    <p className="font-semibold text-lg">{session?.user?.name}</p>
                    <p className="text-muted-foreground">{session?.user?.email}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Display Name</label>
                    <input
                      type="text"
                      defaultValue={session?.user?.name || ""}
                      className="input-signal"
                      placeholder="Your name"
                    />
                  </div>
                  <button className="btn-primary">Save Changes</button>
                </div>
              </div>
            )}

            {activeTab === "security" && (
              <div className="card p-6 space-y-6">
                <h2 className="text-lg font-semibold">Security</h2>
                
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-[hsl(var(--verified)/.1)] border border-[hsl(var(--verified)/.2)]">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 rounded-full bg-[hsl(var(--verified)/.15)] flex items-center justify-center">
                        <svg className="w-5 h-5 text-[hsl(var(--verified))]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                        </svg>
                      </div>
                      <div>
                        <p className="font-medium text-[hsl(var(--verified))]">End-to-End Encryption Active</p>
                        <p className="text-sm text-muted-foreground">Your messages are encrypted</p>
                      </div>
                    </div>
                  </div>

                  <div className="border-t pt-4">
                    <h3 className="font-medium mb-3">Change Password</h3>
                    <div className="space-y-3">
                      <input
                        type="password"
                        className="input-signal"
                        placeholder="Current password"
                      />
                      <input
                        type="password"
                        className="input-signal"
                        placeholder="New password"
                      />
                      <input
                        type="password"
                        className="input-signal"
                        placeholder="Confirm new password"
                      />
                      <button className="btn-primary">Update Password</button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "privacy" && (
              <div className="card p-6 space-y-6">
                <h2 className="text-lg font-semibold">Privacy</h2>
                
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 rounded-xl bg-secondary">
                    <div>
                      <p className="font-medium">Read Receipts</p>
                      <p className="text-sm text-muted-foreground">Let others know when you've read their messages</p>
                    </div>
                    <button className="relative w-11 h-6 rounded-full bg-[hsl(var(--signal-blue))]">
                      <span className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-white shadow" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-xl bg-secondary">
                    <div>
                      <p className="font-medium">Typing Indicators</p>
                      <p className="text-sm text-muted-foreground">Show when you're typing a message</p>
                    </div>
                    <button className="relative w-11 h-6 rounded-full bg-[hsl(var(--signal-blue))]">
                      <span className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-white shadow" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-xl bg-secondary">
                    <div>
                      <p className="font-medium">Last Seen</p>
                      <p className="text-sm text-muted-foreground">Show when you were last active</p>
                    </div>
                    <button className="relative w-11 h-6 rounded-full bg-muted">
                      <span className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "account" && (
              <div className="space-y-6">
                <div className="card p-6">
                  <h2 className="text-lg font-semibold mb-4">Account Information</h2>
                  <dl className="space-y-3">
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">Email</dt>
                      <dd className="font-medium">{session?.user?.email}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">Account Created</dt>
                      <dd className="font-medium">-</dd>
                    </div>
                  </dl>
                </div>

                <div className="card p-6 border-destructive/20">
                  <h2 className="text-lg font-semibold text-destructive mb-2">Danger Zone</h2>
                  <p className="text-sm text-muted-foreground mb-4">
                    Once you delete your account, there is no going back. All your data will be permanently removed.
                  </p>
                  
                  {!showDeleteConfirm ? (
                    <button
                      onClick={() => setShowDeleteConfirm(true)}
                      className="btn-danger"
                    >
                      Delete Account
                    </button>
                  ) : (
                    <div className="space-y-4 p-4 rounded-xl bg-destructive/10">
                      <p className="font-medium text-destructive">
                        Are you sure you want to delete your account?
                      </p>
                      <p className="text-sm text-muted-foreground">
                        This will permanently delete:
                      </p>
                      <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1">
                        <li>Your profile and settings</li>
                        <li>All your messages</li>
                        <li>Your encryption keys</li>
                        <li>Chat memberships</li>
                      </ul>
                      
                      {deleteError && (
                        <div className="p-3 rounded-lg bg-destructive/20 text-destructive text-sm">
                          {deleteError}
                        </div>
                      )}
                      
                      <div className="flex gap-3">
                        <button
                          onClick={() => setShowDeleteConfirm(false)}
                          className="btn-secondary"
                          disabled={isDeleting}
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleDeleteAccount}
                          className="btn-danger"
                          disabled={isDeleting}
                        >
                          {isDeleting ? "Deleting..." : "Yes, Delete My Account"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
