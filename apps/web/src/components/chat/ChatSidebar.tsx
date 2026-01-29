"use client";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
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
  const chats = useQuery(api.chats.listUserChats);

  if (!chats) {
    return (
      <div className={cn("bg-gray-50 p-4", className)}>
        <div className="animate-pulse space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-12 bg-gray-200 rounded-md" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("bg-gray-50 flex flex-col", className)}>
      <div className="p-4 border-b">
        <h2 className="font-semibold text-gray-900">Chats</h2>
      </div>

      <div className="flex-1 overflow-y-auto">
        {chats.length === 0 ? (
          <div className="p-4 text-center text-gray-500 text-sm">
            No conversations yet
          </div>
        ) : (
          <ul className="divide-y divide-gray-200">
            {chats.map((chat) => (
              <li key={chat._id}>
                <button
                  onClick={() => onSelectChat(chat._id)}
                  className={cn(
                    "w-full px-4 py-3 text-left hover:bg-gray-100 transition-colors",
                    selectedChatId === chat._id && "bg-blue-50 hover:bg-blue-50"
                  )}
                >
                  <div className="flex items-center space-x-3">
                    <div
                      className={cn(
                        "w-10 h-10 rounded-full flex items-center justify-center text-white font-medium",
                        chat.type === "direct"
                          ? "bg-blue-500"
                          : chat.type === "group"
                            ? "bg-green-500"
                            : "bg-purple-500"
                      )}
                    >
                      {chat.type === "direct"
                        ? "DM"
                        : chat.type === "group"
                          ? "G"
                          : "#"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">
                        {chat.name || "Direct Message"}
                      </p>
                      <p className="text-sm text-gray-500 truncate">
                        {chat.type === "channel" && chat.description}
                        {chat.type === "group" && `${chat.memberCount || 0} members`}
                      </p>
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
