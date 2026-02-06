"use client";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import { MessageInput } from "./MessageInput";
import { cn } from "../../lib/utils";
import { useEffect, useRef } from "react";
import { useSession } from "../../lib/auth-client";

interface ChatViewProps {
  chatId: Id<"chats">;
  className?: string;
}

export function ChatView({ chatId, className }: ChatViewProps) {
  const messagesData = useQuery(api.messages.list, { chatId });
  const chatData = useQuery(api.chats.get, { chatId });
  const { data: session } = useSession();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messages = messagesData?.messages ?? [];

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (!messagesData) {
    return (
      <div className={cn("flex flex-col bg-background", className)}>
        <div className="flex-1 p-4">
          <div className="animate-pulse space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex space-x-3">
                <div className="w-10 h-10 bg-muted rounded-full" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-muted rounded w-1/4" />
                  <div className="h-16 bg-muted rounded-2xl w-3/4" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Get current user ID from chat members or session
  const currentUserMembership = chatData?.membership;
  const currentUserId = currentUserMembership?.userId;

  return (
    <div className={cn("flex flex-col bg-background h-full", className)}>
      {/* Chat header */}
      <div className="flex items-center justify-between px-4 py-3 border-b bg-card">
        <div className="flex items-center gap-3">
          <div className="avatar avatar-blue">
            {chatData?.type === "channel" ? "#" : chatData?.name?.charAt(0).toUpperCase() || "C"}
          </div>
          <div>
            <h2 className="font-semibold text-foreground">
              {chatData?.name || "Chat"}
            </h2>
            <div className="flex items-center gap-2">
              {chatData?.encrypted ? (
                <span className="encryption-badge">
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                  Encrypted
                </span>
              ) : (
                <span className="text-xs text-muted-foreground">
                  {chatData?.members?.length || 0} members
                </span>
              )}
            </div>
          </div>
        </div>
        <button className="btn-icon" aria-label="More options">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
          </svg>
        </button>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-hide">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <p className="font-medium">No messages yet</p>
            <p className="text-sm">Start the conversation!</p>
          </div>
        ) : (
          <>
            {messages.map((message, index) => {
              const isOwnMessage = currentUserId && message.senderId === currentUserId;
              const showAvatar = !isOwnMessage && (
                index === 0 || 
                messages[index - 1]?.senderId !== message.senderId
              );
              const isLastInGroup = 
                index === messages.length - 1 || 
                messages[index + 1]?.senderId !== message.senderId;

              return (
                <div
                  key={message._id}
                  className={cn(
                    "flex gap-2",
                    isOwnMessage ? "justify-end" : "justify-start"
                  )}
                >
                  {!isOwnMessage && (
                    <div className="w-8 flex-shrink-0">
                      {showAvatar && (
                        <div className="avatar avatar-blue w-8 h-8 text-xs">
                          {message.sender?.name?.charAt(0).toUpperCase() || "?"}
                        </div>
                      )}
                    </div>
                  )}
                  <div className={cn("flex flex-col", isOwnMessage ? "items-end" : "items-start")}>
                    {showAvatar && !isOwnMessage && (
                      <span className="text-xs text-muted-foreground mb-1 ml-1">
                        {message.sender?.name || "Unknown"}
                      </span>
                    )}
                    <div
                      className={cn(
                        "chat-bubble",
                        isOwnMessage ? "chat-bubble-out" : "chat-bubble-in"
                      )}
                    >
                      {message.deleted ? (
                        <span className="italic text-muted-foreground">Message deleted</span>
                      ) : (
                        <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                      )}
                    </div>
                    {isLastInGroup && (
                      <div className="message-time flex items-center gap-1 px-1">
                        <span>
                          {new Date(message.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        {message.editedAt && <span>• edited</span>}
                        {isOwnMessage && (
                          <svg className="w-3 h-3 text-[hsl(var(--signal-blue))]" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
                          </svg>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Message input */}
      <div className="border-t bg-card p-3">
        <MessageInput chatId={chatId} />
      </div>
    </div>
  );
}
