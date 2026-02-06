"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import { CreateChatDialog } from "./CreateChatDialog";
import { cn } from "../../lib/utils";

interface ChatSidebarProps {
  selectedChatId?: Id<"chats">;
  onSelectChat: (chatId: Id<"chats">) => void;
  className?: string;
}

export function ChatSidebar({
  selectedChatId,
  onSelectChat,
  className,
}: ChatSidebarProps) {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const chats = useQuery(api.chats.list, {});

  const filteredChats = chats?.filter((chat) => 
    !searchQuery || 
    chat.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!chats) {
    return (
      <aside className={cn("bg-card flex flex-col", className)}>
        <div className="p-4 border-b">
          <div className="h-10 bg-muted rounded-full animate-pulse" />
        </div>
        <div className="p-3 space-y-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center gap-3 p-3">
              <div className="w-12 h-12 bg-muted rounded-full animate-pulse" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-muted rounded w-3/4 animate-pulse" />
                <div className="h-3 bg-muted rounded w-1/2 animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </aside>
    );
  }

  return (
    <aside className={cn("bg-card flex flex-col", className)}>
      {/* Header with search */}
      <div className="p-4 border-b space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-foreground">Chats</h2>
          <button
            onClick={() => setIsCreateDialogOpen(true)}
            className="btn-icon"
            aria-label="New chat"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        </div>
        
        {/* Search input */}
        <div className="relative">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input-signal pl-10"
          />
        </div>
      </div>

      {/* Chat list */}
      <div className="flex-1 overflow-y-auto scrollbar-hide">
        {filteredChats?.length === 0 ? (
          <div className="p-6 text-center">
            <div className="w-16 h-16 mx-auto rounded-full bg-muted flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <p className="text-muted-foreground font-medium">No conversations yet</p>
            <button
              onClick={() => setIsCreateDialogOpen(true)}
              className="mt-3 text-[hsl(var(--signal-blue))] hover:underline font-medium text-sm"
            >
              Start a new chat
            </button>
          </div>
        ) : (
          <ul>
            {filteredChats?.map((chat) => {
              const isSelected = selectedChatId === chat._id;
              const lastMessagePreview = chat.lastMessage?.content 
                ? chat.lastMessage.content.slice(0, 40) + (chat.lastMessage.content.length > 40 ? "..." : "")
                : "No messages yet";

              return (
                <li key={chat._id}>
                  <button
                    onClick={() => onSelectChat(chat._id)}
                    className={cn(
                      "chat-list-item w-full",
                      isSelected && "active"
                    )}
                  >
                    {/* Avatar */}
                    <div
                      className={cn(
                        "avatar flex-shrink-0",
                        chat.type === "direct"
                          ? "bg-[hsl(var(--signal-blue))] text-white"
                          : chat.type === "group"
                            ? "bg-emerald-500 text-white"
                            : "bg-purple-500 text-white"
                      )}
                    >
                      {chat.type === "channel"
                        ? "#"
                        : chat.name?.charAt(0).toUpperCase() || "?"}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0 text-left">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium text-foreground truncate">
                          {chat.name || "Direct Message"}
                        </p>
                        {chat.lastMessageAt && (
                          <span className="text-xs text-muted-foreground flex-shrink-0">
                            {formatTime(chat.lastMessageAt)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm text-muted-foreground truncate">
                          {lastMessagePreview}
                        </p>
                        {chat.unreadCount > 0 && (
                          <span className="flex-shrink-0 w-5 h-5 rounded-full bg-[hsl(var(--signal-blue))] text-white text-xs flex items-center justify-center font-medium">
                            {chat.unreadCount > 9 ? "9+" : chat.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <CreateChatDialog
        isOpen={isCreateDialogOpen}
        onClose={() => setIsCreateDialogOpen(false)}
        onChatCreated={(chatId) => {
          onSelectChat(chatId);
        }}
      />
    </aside>
  );
}

function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } else if (diffDays === 1) {
    return "Yesterday";
  } else if (diffDays < 7) {
    return date.toLocaleDateString([], { weekday: "short" });
  } else {
    return date.toLocaleDateString([], { month: "short", day: "numeric" });
  }
}
