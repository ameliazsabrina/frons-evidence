"use client";

import { cn } from "@/lib/utils";
import { Message } from "@/lib/api";
import { format, formatDistance } from "date-fns";
import { User, Bot, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";

interface ChatBubbleProps {
  message: Message;
}

export function ChatBubble({ message }: ChatBubbleProps) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';
  const isAssistant = message.role === 'assistant';

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy message:', error);
    }
  };

  const formatTime = (dateString: string) => {
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return 'Now';
      }
      return format(date, 'HH:mm');
    } catch (error) {
      console.warn('Invalid date format:', dateString);
      return 'Now';
    }
  };

  return (
    <div
      className={cn(
        "flex w-full gap-3 group",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      {isAssistant && (
        <div className="flex-shrink-0">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
            <Bot className="w-4 h-4 text-primary" />
          </div>
        </div>
      )}

      <div
        className={cn(
          "flex flex-col gap-1 max-w-[70%]",
          isUser ? "items-end" : "items-start"
        )}
      >
        <div
          className={cn(
            "rounded-2xl px-4 py-3 text-sm relative group/bubble",
            isUser
              ? "bg-primary text-primary-foreground"
              : "bg-muted border"
          )}
        >
          <div className="whitespace-pre-wrap break-words">
            {message.content}
          </div>

          {isAssistant && (
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                "absolute -right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover/bubble:opacity-100 transition-opacity",
                "h-6 w-6 p-0 bg-background border shadow-sm hover:bg-accent"
              )}
              onClick={copyToClipboard}
            >
              {copied ? (
                <Check className="w-3 h-3" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
            </Button>
          )}
        </div>

        <div className="text-xs text-muted-foreground px-1">
          {formatTime(message.created_at)}
        </div>
      </div>

      {isUser && (
        <div className="flex-shrink-0">
          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
            <User className="w-4 h-4 text-primary-foreground" />
          </div>
        </div>
      )}
    </div>
  );
}