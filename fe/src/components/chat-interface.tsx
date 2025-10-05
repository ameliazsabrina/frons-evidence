"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChatBubble } from "@/components/chat-bubble";
import { TypingIndicator } from "@/components/typing-indicator";
import { cn } from "@/lib/utils";
import { Database, Paperclip, ArrowUp, Loader2 } from "lucide-react";
import { apiClient, type Message } from "@/lib/api";

interface ChatInterfaceProps {
  conversationId?: string;
  onNewConversation?: (conversationId: string) => void;
}

export function ChatInterface({ conversationId, onNewConversation }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  useEffect(() => {
    if (conversationId) {
      loadMessages();
    } else {
      setMessages([]);
    }
  }, [conversationId]);

  const loadMessages = async () => {
    if (!conversationId) return;

    try {
      const response = await apiClient.getMessages(conversationId);
      if (response.data) {
        setMessages(response.data);
      }
    } catch (error) {
      console.error("Failed to load messages:", error);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput("");
    setIsLoading(true);
    setIsTyping(true);

    const tempUserMessage: Message = {
      id: Date.now().toString(),
      content: userMessage,
      role: 'user',
      created_at: new Date().toISOString(),
      conversation_id: conversationId || '',
    };

    setMessages(prev => [...prev, tempUserMessage]);

    try {
      const response = await apiClient.createChat(userMessage, conversationId);

      if (response.data) {
        const data = response.data.data || response.data; 

        if (!conversationId && data.conversation_id) {
          onNewConversation?.(data.conversation_id);
        }

        if (data.message?.content) {
          const aiMessage: Message = {
            id: data.message.id || Date.now().toString() + '_ai',
            content: data.message.content,
            role: 'assistant',
            created_at: new Date().toISOString(),
            conversation_id: data.conversation_id || conversationId || '',
          };

          setMessages(prev => [...prev.slice(0, -1), {
            ...tempUserMessage,
            id: data.user_message_id || tempUserMessage.id,
            conversation_id: data.conversation_id || conversationId || '',
          }, aiMessage]);
        }
      }
    } catch (error) {
      console.error("Error sending message:", error);
      setMessages(prev => prev.slice(0, -1));
    } finally {
      setIsLoading(false);
      setIsTyping(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && !isTyping ? (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            <div className="text-center">
              <p className="text-lg font-medium mb-2">Start a conversation</p>
              <p className="text-sm">Ask me anything to get started!</p>
            </div>
          </div>
        ) : (
          <>
            {messages.map((message) => (
              <ChatBubble key={message.id} message={message} />
            ))}
            {isTyping && <TypingIndicator />}
          </>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 border-t bg-background">
        <Card className="rounded-xl border bg-card p-3 shadow-sm">
          <div className="flex flex-col gap-3">
            <label htmlFor="chat-input" className="sr-only">
              Chat message
            </label>
            <textarea
              id="chat-input"
              placeholder="Type your message..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
              className={cn(
                "min-h-12 w-full resize-none rounded-lg border bg-background px-3 py-3 text-sm outline-none",
                "placeholder:text-muted-foreground/70",
                isLoading && "opacity-50 cursor-not-allowed"
              )}
              rows={1}
              style={{
                height: 'auto',
                minHeight: '48px',
                maxHeight: '120px',
              }}
              onInput={(e) => {
                const target = e.target as HTMLTextAreaElement;
                target.style.height = 'auto';
                target.style.height = Math.min(target.scrollHeight, 120) + 'px';
              }}
            />
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <Badge
                  variant="secondary"
                  className="gap-1 rounded-full px-2 py-1 text-xs"
                >
                  <Database className="h-3.5 w-3.5" aria-hidden="true" />
                  40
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
                onClick={sendMessage}
                disabled={!input.trim() || isLoading}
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
      </div>
    </div>
  );
}