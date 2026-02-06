"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { cn } from "../../lib/utils";
import { Id } from "../../../convex/_generated/dataModel";

interface CreateChatDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onChatCreated: (chatId: Id<"chats">) => void;
  className?: string;
}

type ChatType = "direct" | "group" | "channel";

export function CreateChatDialog({
  isOpen,
  onClose,
  onChatCreated,
  className,
}: CreateChatDialogProps) {
  const [chatType, setChatType] = useState<ChatType>("group");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [encrypted, setEncrypted] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const createChat = useMutation(api.chats.create);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim() && chatType !== "direct") {
      setError("Name is required");
      return;
    }

    setIsCreating(true);
    try {
      const chatId = await createChat({
        type: chatType,
        name: name.trim() || undefined,
        description: description.trim() || undefined,
      });
      resetForm();
      onChatCreated(chatId);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create chat");
    } finally {
      setIsCreating(false);
    }
  };

  const resetForm = () => {
    setChatType("group");
    setName("");
    setDescription("");
    setEncrypted(true);
    setError(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="dialog-overlay"
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Dialog */}
      <div
        className={cn("dialog-content", className)}
        role="dialog"
        aria-labelledby="create-chat-title"
        aria-modal="true"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 id="create-chat-title" className="text-xl font-bold text-foreground">
            Create New Chat
          </h2>
          <button
            onClick={handleClose}
            className="btn-icon"
            aria-label="Close"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="rounded-xl bg-destructive/10 p-4 text-sm text-destructive flex items-center gap-2">
              <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {error}
            </div>
          )}

          {/* Chat Type Selection */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-foreground">
              Chat Type
            </label>
            <div className="flex gap-2">
              {(["group", "channel"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setChatType(type)}
                  className={cn(
                    "flex-1 px-4 py-3 rounded-xl border-2 text-sm font-medium transition-all",
                    chatType === type
                      ? "border-[hsl(var(--signal-blue))] bg-accent text-[hsl(var(--signal-blue))]"
                      : "border-border hover:bg-secondary"
                  )}
                >
                  <div className="flex flex-col items-center gap-1">
                    {type === "group" ? (
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
                      </svg>
                    )}
                    <span className="capitalize">{type}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Chat Name */}
          <div className="space-y-2">
            <label
              htmlFor="chat-name"
              className="block text-sm font-medium text-foreground"
            >
              {chatType === "channel" ? "Channel Name" : "Group Name"}
            </label>
            <input
              id="chat-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={chatType === "channel" ? "e.g., general" : "e.g., Project Team"}
              className="input-signal"
              required
            />
          </div>

          {/* Description (for channels) */}
          {chatType === "channel" && (
            <div className="space-y-2">
              <label
                htmlFor="chat-description"
                className="block text-sm font-medium text-foreground"
              >
                Description (optional)
              </label>
              <textarea
                id="chat-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What's this channel about?"
                rows={2}
                className="input-signal resize-none rounded-xl"
              />
            </div>
          )}

          {/* Encryption toggle */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-secondary">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[hsl(var(--verified)/.15)] flex items-center justify-center">
                <svg className="w-5 h-5 text-[hsl(var(--verified))]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <div>
                <p className="font-medium text-sm">End-to-end encryption</p>
                <p className="text-xs text-muted-foreground">Messages are encrypted on your device</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setEncrypted(!encrypted)}
              className={cn(
                "relative w-11 h-6 rounded-full transition-colors",
                encrypted ? "bg-[hsl(var(--signal-blue))]" : "bg-muted"
              )}
            >
              <span
                className={cn(
                  "absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform shadow",
                  encrypted && "translate-x-5"
                )}
              />
            </button>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="btn-secondary flex-1"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreating}
              className="btn-primary flex-1"
            >
              {isCreating ? "Creating..." : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
