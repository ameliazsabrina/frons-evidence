"use client";

import { Bot } from "lucide-react";

export function TypingIndicator() {
  return (
    <div className="flex w-full gap-3 justify-start">
      <div className="flex-shrink-0">
        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
          <Bot className="w-4 h-4 text-primary" />
        </div>
      </div>

      <div className="flex flex-col gap-1 max-w-[70%] items-start">
        <div className="bg-muted border rounded-2xl px-4 py-3 text-sm">
          <div className="flex items-center space-x-1">
            <div className="flex space-x-1">
              <div className="w-2 h-2 bg-muted-foreground/60 rounded-full animate-pulse"></div>
              <div className="w-2 h-2 bg-muted-foreground/60 rounded-full animate-pulse delay-75"></div>
              <div className="w-2 h-2 bg-muted-foreground/60 rounded-full animate-pulse delay-150"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}