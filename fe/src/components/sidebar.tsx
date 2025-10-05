"use client";

import type React from "react";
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
  MessageSquare,
  MoreHorizontal,
  FileText,
  Quote,
  ListTree,
} from "lucide-react";

type ChatItem = {
  id: string;
  title: string;
  timestamp: string;
  active?: boolean;
};

const chatHistory: ChatItem[] = [
  {
    id: "1",
    title: "Blockchain Technology Research",
    timestamp: "2h ago",
    active: true,
  },
  { id: "2", title: "Machine Learning Fundamentals", timestamp: "1d ago" },
  { id: "3", title: "Climate Change Analysis", timestamp: "2d ago" },
  { id: "4", title: "AI Ethics Discussion", timestamp: "3d ago" },
  { id: "5", title: "Data Science Applications", timestamp: "1w ago" },
  { id: "6", title: "Quantum Computing Overview", timestamp: "1w ago" },
  { id: "7", title: "Renewable Energy Solutions", timestamp: "2w ago" },
];

type MenuItem = {
  label: string;
  icon: React.ElementType;
};

const menuItems: MenuItem[] = [
  { label: "My PDFs", icon: FileText },
  { label: "Citation Generator", icon: Quote },
  { label: "Extract Data", icon: ListTree },
];

export function Sidebar() {
  return (
    <SidebarPrimitive>
      <SidebarHeader>
        <Button className="w-full justify-start gap-2">
          <Plus className="h-4 w-4" />
          New chat
        </Button>
      </SidebarHeader>

      <SidebarContent>
        <SidebarMenu>
          {chatHistory.map((chat) => (
            <SidebarMenuItem key={chat.id}>
              <SidebarMenuButton isActive={chat.active}>
                <MessageSquare className="h-4 w-4" />
                <span className="truncate">{chat.title}</span>
                <div className="ml-auto opacity-0 group-hover:opacity-100">
                  <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                    <MoreHorizontal className="h-3 w-3" />
                  </Button>
                </div>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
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
        <div className="flex items-center gap-2 p-2">
          <div className="h-8 w-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-600" />
          <div className="flex-1 truncate">
            <p className="truncate text-sm font-medium">Amelia Sabrina</p>
            <p className="truncate text-xs text-muted-foreground">
              amelia@example.com
            </p>
          </div>
        </div>
      </SidebarFooter>
    </SidebarPrimitive>
  );
}
