"use client";

import type React from "react";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Sidebar as SidebarPrimitive,
  SidebarContent,
  SidebarHeader,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";
import {
  Plus,
  MoreHorizontal,
  Loader2,
  FileText,
  Quote,
  ListTree,
} from "lucide-react";
import { usePrivy } from "@privy-io/react-auth";
import { apiClient, type Conversation } from "@/lib/api";

type ChatItem = {
  id: string;
  title: string;
  timestamp: string;
  active?: boolean;
};

type MenuItem = {
  label: string;
  icon: React.ElementType;
};

const menuItems: MenuItem[] = [
  { label: "My PDFs", icon: FileText },
  { label: "Citation Generator", icon: Quote },
  { label: "Extract Data", icon: ListTree },
];

function formatTimestamp(dateString: string): string {
  const now = new Date();
  const date = new Date(dateString);
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return "Just now";
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  if (diffInSeconds < 604800)
    return `${Math.floor(diffInSeconds / 86400)}d ago`;
  return `${Math.floor(diffInSeconds / 604800)}w ago`;
}

interface SidebarProps {
  onConversationSelect?: (conversationId: string) => void;
  activeConversationId?: string;
}

export function Sidebar({
  onConversationSelect,
  activeConversationId,
}: SidebarProps = {}) {
  const { user, authenticated } = usePrivy();
  const [conversations, setConversations] = useState<ChatItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadConversations();
  }, []);

  const loadConversations = async () => {
    setLoading(true);
    try {
      const response = await apiClient.getConversations(20);
      if (response.data && Array.isArray(response.data)) {
        const chatItems: ChatItem[] = response.data.map(
          (conv: Conversation) => ({
            id: conv.id,
            title: conv.title,
            timestamp: formatTimestamp(conv.updated_at || conv.created_at),
            active: conv.id === activeConversationId,
          })
        );
        setConversations(chatItems);
      } else {
        setConversations([]);
      }
    } catch (error) {
      console.error("Failed to load conversations:", error);
      setConversations([]);
    } finally {
      setLoading(false);
    }
  };

  const handleNewChat = () => {
    onConversationSelect?.("");
  };

  const handleConversationClick = (conversationId: string) => {
    onConversationSelect?.(conversationId);
    setConversations((prev) =>
      prev.map((conv) => ({
        ...conv,
        active: conv.id === conversationId,
      }))
    );
  };

  return (
    <SidebarPrimitive>
      <SidebarHeader>
        <Button className="w-full justify-start gap-2" onClick={handleNewChat}>
          <Plus className="h-4 w-4" />
          New chat
        </Button>
      </SidebarHeader>

      <SidebarContent>
        <SidebarMenu>
          {loading ? (
            <SidebarMenuItem>
              <div className="flex items-center justify-center py-4">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="ml-2 text-sm text-muted-foreground">
                  Loading conversations...
                </span>
              </div>
            </SidebarMenuItem>
          ) : conversations.length === 0 ? (
            <SidebarMenuItem>
              <div className="text-center py-4 text-sm text-muted-foreground">
                No conversations yet
              </div>
            </SidebarMenuItem>
          ) : (
            conversations.map((chat) => (
              <SidebarMenuItem key={chat.id}>
                <SidebarMenuButton
                  isActive={chat.active}
                  onClick={() => handleConversationClick(chat.id)}
                >
                  <span className="truncate">{chat.title}</span>
                  <div className="ml-auto opacity-0 group-hover:opacity-100">
                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                      <MoreHorizontal className="h-3 w-3" />
                    </Button>
                  </div>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))
          )}
        </SidebarMenu>

        <div className="mt-auto">
          <SidebarMenu>
            {menuItems.map((item) => (
              <SidebarMenuItem key={item.label}>
                <SidebarMenuButton>
                  <item.icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </div>
      </SidebarContent>

      <SidebarFooter>
        {authenticated && user ? (
          <div className="flex items-center gap-2 p-2">
            <div className="h-8 w-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-600" />
            <div className="flex-1 truncate">
              <p className="truncate text-sm font-medium">
                {user.google?.name ||
                  (user.email &&
                  typeof user.email === "object" &&
                  "address" in user.email
                    ? user.email.address
                    : typeof user.email === "string"
                    ? user.email
                    : `User ${user.id.slice(-8)}`)}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {user.google?.email ||
                  (user.email &&
                  typeof user.email === "object" &&
                  "address" in user.email
                    ? user.email.address
                    : typeof user.email === "string"
                    ? user.email
                    : "Connected")}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 p-2">
            <div className="h-8 w-8 rounded-full bg-muted" />
            <div className="flex-1 truncate">
              <p className="truncate text-sm font-medium text-muted-foreground">
                Not Connected
              </p>
              <p className="truncate text-xs text-muted-foreground">
                Sign in to continue
              </p>
            </div>
          </div>
        )}
      </SidebarFooter>
    </SidebarPrimitive>
  );
}
