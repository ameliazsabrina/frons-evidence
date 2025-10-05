"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Sidebar } from "@/components/sidebar";
import { ChatInterface } from "@/components/chat-interface";
import { WalletConnection } from "@/components/wallet-connection";
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Tag } from "lucide-react";

export default function ChatPage() {
  const searchParams = useSearchParams();
  const [currentConversationId, setCurrentConversationId] = useState<
    string | undefined
  >();
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const conversationParam = searchParams.get("conversation");
    if (conversationParam) {
      setCurrentConversationId(conversationParam);
    }
  }, [searchParams]);

  const handleNewConversation = (conversationId: string) => {
    setCurrentConversationId(conversationId);
    setRefreshKey((prev) => prev + 1);
  };

  const handleConversationChange = (conversationId: string) => {
    setCurrentConversationId(conversationId);
  };

  return (
    <>
      <Sidebar
        key={refreshKey}
        onConversationSelect={handleConversationChange}
        activeConversationId={currentConversationId}
      />
      <SidebarInset>
        <div className="flex flex-col h-screen">
          <header className="flex items-center justify-between p-4 border-b bg-background">
            <div className="flex items-center gap-3">
              <SidebarTrigger />
              <h1 className="text-lg font-semibold">Chat</h1>
            </div>
            <div className="flex items-center gap-3">
              <WalletConnection />
            </div>
          </header>

          <div className="flex-1 min-h-0">
            <ChatInterface
              conversationId={currentConversationId}
              onNewConversation={handleNewConversation}
            />
          </div>
        </div>
      </SidebarInset>
    </>
  );
}
