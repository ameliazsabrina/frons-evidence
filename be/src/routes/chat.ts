import { Hono } from "hono";
import { AIService } from "../services/ai";
import { CreditService } from "../services/credits";
import { ConversationService } from "../services/conversation";
import { DatabaseService } from "../services/database";
import { authMiddleware } from "../middleware/auth";
import { chatRequestSchema } from "../schemas/chat";
import type { ChatMessage, ChatResponse } from "../types/chat";
import { randomUUID } from "crypto";

const chat = new Hono();

let aiService: AIService;
let creditService: CreditService;
let conversationService: ConversationService;
let databaseService: DatabaseService;

export function initializeChatServices(openaiApiKey: string) {
  aiService = new AIService(openaiApiKey);
  creditService = new CreditService();
  conversationService = new ConversationService();
  databaseService = DatabaseService.getInstance();
}

chat.use("*", authMiddleware.optionalAuth);

chat.post("/", async (c) => {
  try {
    if (!aiService) {
      return c.json(
        {
          error:
            "AI service not initialized. Please check API key configuration.",
        },
        500
      );
    }

    const body = await c.req.json();
    const validatedData = chatRequestSchema.parse(body);

    const userId = authMiddleware.getUserId(c) || validatedData.user_id;

    const creditInfo = await creditService.getCreditInfoLegacy(userId);
    if (creditInfo.credits_remaining <= 0) {
      return c.json({ error: "Insufficient credits" }, 402);
    }

    let conversationId = validatedData.conversation_id;
    let conversation = null;

    if (conversationId) {
      conversation = await conversationService.getConversation(
        conversationId,
        userId
      );
      if (!conversation) {
        return c.json({ error: "Conversation not found" }, 404);
      }
    } else {
      conversation = await conversationService.createConversation(
        userId,
        validatedData.message.slice(0, 50) +
          (validatedData.message.length > 50 ? "..." : "")
      );
      conversationId = conversation.id;
    }

    const conversationMessages = await conversationService.getChatMessages(
      conversationId,
      userId
    );

    const messages = [
      {
        role: "system" as const,
        content:
          "You are FronsAI, a helpful AI research assistant. You help users with research tasks, writing, data analysis, and academic work. Be concise, accurate, and helpful.",
      },
      ...conversationMessages
        .filter((msg) => msg.role !== "system")
        .slice(-10)
        .map((msg) => ({
          role: msg.role as "user" | "assistant",
          content: msg.content,
        })),
      {
        role: "user" as const,
        content: validatedData.message,
      },
    ];

    const userMessage = await conversationService.addMessage(
      conversationId,
      "user",
      validatedData.message,
      undefined,
      0
    );

    const aiResponse = await aiService.generateChatCompletion(messages, {
      model: validatedData.model,
      max_tokens: validatedData.max_tokens,
      temperature: validatedData.temperature,
    });

    const tokenCost = creditService.calculateTokenCost(
      aiResponse.usage?.total_tokens || 0
    );

    let creditDeducted = true;
    if (authMiddleware.isAuthenticated(c)) {
      creditDeducted = await creditService.deductCredits(
        userId,
        tokenCost,
        "AI chat completion"
      );
    } else {
      const legacyCreditInfo = await creditService.getCreditInfoLegacy(userId);
      if (legacyCreditInfo.credits_remaining < tokenCost) {
        creditDeducted = false;
      }
    }

    if (!creditDeducted) {
      return c.json({ error: "Insufficient credits for this request" }, 402);
    }

    const assistantMessage = await conversationService.addMessage(
      conversationId,
      "assistant",
      aiResponse.content,
      validatedData.model,
      aiResponse.usage?.total_tokens || 0
    );

    if (authMiddleware.isAuthenticated(c)) {
      await creditService.logUsage(
        userId,
        conversationId,
        assistantMessage.id,
        validatedData.model || "gpt-3.5-turbo",
        aiResponse.usage?.prompt_tokens || 0,
        aiResponse.usage?.completion_tokens || 0,
        aiResponse.usage?.total_tokens || 0,
        tokenCost
      );
    }

    const response: ChatResponse = {
      id: aiResponse.id,
      conversation_id: conversationId,
      message: {
        id: assistantMessage.id,
        role: "assistant",
        content: aiResponse.content,
        timestamp: new Date(assistantMessage.created_at),
      },
      usage: {
        prompt_tokens: aiResponse.usage?.prompt_tokens || 0,
        completion_tokens: aiResponse.usage?.completion_tokens || 0,
        total_tokens: aiResponse.usage?.total_tokens || 0,
      },
      model: aiResponse.model,
    };

    const updatedCreditInfo = await creditService.getCreditInfoLegacy(userId);

    return c.json({
      success: true,
      data: response,
      credits_remaining: updatedCreditInfo.credits_remaining,
    });
  } catch (error) {
    console.error("Chat error:", error);

    if (error instanceof Error && error.message.includes("parse")) {
      return c.json(
        { error: "Invalid request data", details: error.message },
        400
      );
    }

    return c.json({ error: "Internal server error" }, 500);
  }
});

chat.post("/stream", async (c) => {
  try {
    if (!aiService) {
      return c.json(
        {
          error:
            "AI service not initialized. Please check API key configuration.",
        },
        500
      );
    }

    const body = await c.req.json();
    const validatedData = chatRequestSchema.parse(body);

    const creditInfo = await creditService.getCreditInfo(validatedData.user_id);
    if (creditInfo.credits_remaining <= 0) {
      return c.json({ error: "Insufficient credits" }, 402);
    }

    const messages = [
      {
        role: "system" as const,
        content:
          "You are FronsAI, a helpful AI research assistant. You help users with research tasks, writing, data analysis, and academic work. Be concise, accurate, and helpful.",
      },
      {
        role: "user" as const,
        content: validatedData.message,
      },
    ];

    const stream = await aiService.generateStreamCompletion(messages, {
      model: validatedData.model,
      max_tokens: validatedData.max_tokens,
      temperature: validatedData.temperature,
    });

    return new Response(
      new ReadableStream({
        async start(controller) {
          const encoder = new TextEncoder();

          try {
            for await (const chunk of stream) {
              const content = chunk.choices[0]?.delta?.content || "";
              if (content) {
                const data = `data: ${JSON.stringify({ content })}\n\n`;
                controller.enqueue(encoder.encode(data));
              }
            }
          } catch (error) {
            console.error("Streaming error:", error);
            const errorData = `data: ${JSON.stringify({
              error: "Streaming error",
            })}\n\n`;
            controller.enqueue(encoder.encode(errorData));
          } finally {
            controller.close();
          }
        },
      }),
      {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
        },
      }
    );
  } catch (error) {
    console.error("Chat stream error:", error);
    return c.json({ error: "Internal server error" }, 500);
  }
});

chat.get("/conversations", async (c) => {
  try {
    const userId = authMiddleware.getUserId(c);
    const limit = parseInt(c.req.query("limit") || "50");

    const conversations = await conversationService.getUserConversations(
      userId,
      limit
    );

    return c.json({
      success: true,
      data: conversations,
    });
  } catch (error) {
    console.error("Get conversations error:", error);
    return c.json({ error: "Internal server error" }, 500);
  }
});

chat.get("/conversations/:id", async (c) => {
  try {
    const conversationId = c.req.param("id");
    const userId = authMiddleware.getUserId(c);

    const conversation = await conversationService.getConversation(
      conversationId,
      userId
    );
    if (!conversation) {
      return c.json({ error: "Conversation not found" }, 404);
    }

    const messages = await conversationService.getChatMessages(
      conversationId,
      userId
    );

    return c.json({
      success: true,
      data: {
        conversation,
        messages,
      },
    });
  } catch (error) {
    console.error("Get conversation error:", error);
    return c.json({ error: "Internal server error" }, 500);
  }
});

chat.patch("/conversations/:id", async (c) => {
  try {
    const conversationId = c.req.param("id");
    const userId = authMiddleware.getUserId(c);
    const body = await c.req.json();

    if (!body.title) {
      return c.json({ error: "Title is required" }, 400);
    }

    const success = await conversationService.updateConversationTitle(
      conversationId,
      userId,
      body.title
    );

    if (!success) {
      return c.json({ error: "Failed to update conversation" }, 500);
    }

    return c.json({
      success: true,
      message: "Conversation updated successfully",
    });
  } catch (error) {
    console.error("Update conversation error:", error);
    return c.json({ error: "Internal server error" }, 500);
  }
});

chat.delete("/conversations/:id", async (c) => {
  try {
    const conversationId = c.req.param("id");
    const userId = authMiddleware.getUserId(c);

    const success = await conversationService.deleteConversation(
      conversationId,
      userId
    );

    if (!success) {
      return c.json({ error: "Failed to delete conversation" }, 500);
    }

    return c.json({
      success: true,
      message: "Conversation deleted successfully",
    });
  } catch (error) {
    console.error("Delete conversation error:", error);
    return c.json({ error: "Internal server error" }, 500);
  }
});

chat.get("/conversations/search", async (c) => {
  try {
    const userId = authMiddleware.getUserId(c);
    const query = c.req.query("q");
    const limit = parseInt(c.req.query("limit") || "20");

    if (!query) {
      return c.json({ error: "Search query is required" }, 400);
    }

    const conversations = await conversationService.searchConversations(
      userId,
      query,
      limit
    );

    return c.json({
      success: true,
      data: conversations,
    });
  } catch (error) {
    console.error("Search conversations error:", error);
    return c.json({ error: "Internal server error" }, 500);
  }
});

export { chat };
