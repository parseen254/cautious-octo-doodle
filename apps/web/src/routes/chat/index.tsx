import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { ChatSidebar, ChatView } from "../../components/chat";
import { Id } from "../../../convex/_generated/dataModel";
import { authClient } from "../../lib/auth-client";

export const Route = createFileRoute("/chat/")({
  component: ChatPage,
  beforeLoad: async () => {
    // Check if user is authenticated
    const session = await authClient.getSession();
    if (!session.data) {
      throw redirect({ to: "/auth/login" });
    }
  },
});

function ChatPage() {
  const [selectedChatId, setSelectedChatId] = useState<Id<"chats"> | undefined>();

  return (
    <div className="h-screen flex">
      {/* Sidebar */}
      <ChatSidebar
        selectedChatId={selectedChatId}
        onSelectChat={setSelectedChatId}
        className="w-80 border-r"
      />

      {/* Main chat area */}
      <div className="flex-1 flex flex-col">
        {selectedChatId ? (
          <ChatView chatId={selectedChatId} className="flex-1" />
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500">
            <div className="text-center">
              <h3 className="text-lg font-medium">No chat selected</h3>
              <p className="text-sm">Select a conversation from the sidebar to start chatting</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
