"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Database, Paperclip, ArrowUp, Loader2 } from "lucide-react";
import { apiClient } from "@/lib/api";
import { useRouter } from "next/navigation";

interface TaskComposerProps {
  onMessageSent?: () => void;
}

export function TaskComposer({ onMessageSent }: TaskComposerProps) {
  const [value, setValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [credits, setCredits] = useState<number>(0);
  const [loadingCredits, setLoadingCredits] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const fetchCredits = async () => {
      try {
        const response = await apiClient.getCredits();
        if (response.data) {
          setCredits(Math.round(response.data.credits_remaining));
        }
      } catch (error) {
        console.error("Failed to fetch credits:", error);
      } finally {
        setLoadingCredits(false);
      }
    };

    fetchCredits();
  }, []);

  const handleSubmit = async () => {
    if (!value.trim() || isLoading) return;

    setIsLoading(true);
    try {
      const response = await apiClient.createChat(value.trim());
      if (response.data) {
        onMessageSent?.();

        if (response.data.credits_remaining !== undefined) {
          setCredits(Math.round(response.data.credits_remaining));
        }

        const data = response.data.data || response.data;
        if (data.conversation_id) {
          router.replace(`/chat?conversation=${data.conversation_id}`);
        } else {
          router.replace("/chat");
        }

        setValue("");
      } else if (response.error) {
        console.error("Failed to send message:", response.error);
        setIsLoading(false);
      }
    } catch (error) {
      console.error("Error sending message:", error);
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <Card className="rounded-xl border bg-card p-3 shadow-sm">
      <div className="flex flex-col gap-3">
        <label htmlFor="composer" className="sr-only">
          Task prompt
        </label>
        <textarea
          id="composer"
          placeholder="Give me any task to work on..."
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isLoading}
          className={cn(
            "min-h-20 w-full resize-y rounded-lg border bg-background px-3 py-3 text-sm outline-none",
            "placeholder:text-muted-foreground/70",
            isLoading && "opacity-50 cursor-not-allowed"
          )}
        />
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <Badge
              variant="secondary"
              className="gap-1 rounded-full px-2 py-1 text-xs"
            >
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              {loadingCredits ? "..." : credits.toLocaleString()}
            </Badge>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full"
              aria-label="Attach"
            >
              <Paperclip className="h-4 w-4" />
            </Button>
            <Badge
              variant="secondary"
              className="rounded-full px-2 py-1 text-xs"
            >
              Deep Search
            </Badge>
          </div>
          <Button
            size="icon"
            className="rounded-full"
            aria-label="Send"
            onClick={handleSubmit}
            disabled={!value.trim() || isLoading}
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowUp className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
    </Card>
  );
}
