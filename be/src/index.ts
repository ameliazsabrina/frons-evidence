import { Hono } from "hono";
import { cors } from "hono/cors";
import { chat, initializeChatServices } from "./routes/chat";
import { credits } from "./routes/credits";
import { DatabaseService } from "./services/database";

const app = new Hono();

app.use(
  "/*",
  cors({
    origin: ["http://localhost:3000", "http://localhost:3001"],
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["POST", "GET", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
    credentials: true,
  })
);

app.get("/", (c) => {
  return c.json({
    message: "Frons Evidence Backend API",
    version: "1.0.0",
    status: "healthy",
    timestamp: new Date().toISOString(),
  });
});

app.get("/health", (c) => {
  return c.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Initialize environment variables
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || Bun.env.OPENAI_API_KEY;
const SUPABASE_URL = process.env.SUPABASE_URL || Bun.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || Bun.env.SUPABASE_SERVICE_ROLE_KEY;

// Initialize services
async function initializeServices() {
  try {
    // Initialize database
    if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
      const db = DatabaseService.getInstance();
      await db.initialize();
      console.log("✅ Database initialized successfully");
    } else {
      console.warn("⚠️  Supabase configuration not found, running without database");
      console.warn("   Chat history and user management will be limited");
    }

    // Initialize AI services
    if (!OPENAI_API_KEY) {
      console.warn("⚠️  OPENAI_API_KEY not found in environment variables");
      console.warn("   Please set your OpenAI API key to enable AI features");
    } else {
      initializeChatServices(OPENAI_API_KEY);
      console.log("✅ AI services initialized successfully");
    }
  } catch (error) {
    console.error("❌ Service initialization failed:", error);
    process.exit(1);
  }
}

// Initialize services on startup
initializeServices();

app.route("/chat", chat);
app.route("/credits", credits);

app.get("/docs", (c) => {
  return c.json({
    title: "FronsAI Backend API Documentation",
    version: "2.0.0",
    description: "AI Research Assistant with Supabase integration",
    authentication: {
      type: "Bearer Token",
      header: "Authorization: Bearer <jwt_token>",
      note: "Most endpoints support both authenticated and legacy access",
    },
    endpoints: {
      chat: {
        "POST /chat": {
          description: "Generate AI chat response with conversation persistence",
          auth: "Optional",
          body: {
            message: "string (required)",
            conversation_id: "string (optional) - creates new if not provided",
            model: "string (optional, default: gpt-3.5-turbo)",
            max_tokens: "number (optional, default: 1000)",
            temperature: "number (optional, default: 0.7)",
            user_id: "string (optional, for legacy support)",
          },
          response: "ChatResponse with conversation_id and persistent messages",
        },
        "POST /chat/stream": {
          description: "Generate streaming AI chat response",
          auth: "Optional",
          body: "Same as POST /chat",
          response: "Server-Sent Events stream",
        },
        "GET /chat/conversations": {
          description: "Get user's conversation list",
          auth: "Optional",
          query: {
            limit: "number (optional, default: 50)",
          },
        },
        "GET /chat/conversations/:id": {
          description: "Get specific conversation with messages",
          auth: "Optional",
        },
        "PATCH /chat/conversations/:id": {
          description: "Update conversation title",
          auth: "Optional",
          body: {
            title: "string (required)",
          },
        },
        "DELETE /chat/conversations/:id": {
          description: "Delete conversation",
          auth: "Optional",
        },
        "GET /chat/conversations/search": {
          description: "Search conversations",
          auth: "Optional",
          query: {
            q: "string (required) - search query",
            limit: "number (optional, default: 20)",
          },
        },
      },
      credits: {
        "GET /credits": {
          description: "Get user credit information",
          auth: "Optional",
          query: {
            user_id: "string (optional, for legacy support)",
          },
        },
        "POST /credits/check": {
          description: "Check if user has enough credits",
          auth: "Optional",
          body: {
            user_id: "string (optional, for legacy support)",
            tokens: "number (optional, default: 1000)",
          },
        },
        "POST /credits/add": {
          description: "Add credits to user account",
          auth: "Optional",
          body: {
            user_id: "string (optional, for legacy support)",
            amount: "number (required)",
          },
        },
        "GET /credits/pricing": {
          description: "Get pricing information and packages",
          auth: "None",
        },
        "GET /credits/usage": {
          description: "Get user's usage history",
          auth: "Required",
          query: {
            limit: "number (optional, default: 50)",
          },
        },
        "GET /credits/transactions": {
          description: "Get user's credit transaction history",
          auth: "Required",
          query: {
            limit: "number (optional, default: 50)",
          },
        },
      },
    },
    database: {
      provider: "Supabase PostgreSQL",
      features: [
        "User authentication & profiles",
        "Persistent chat conversations",
        "Credit balance & transaction history",
        "Usage analytics & logging",
        "Row Level Security (RLS)",
      ],
    },
  });
});

app.onError((err, c) => {
  console.error("API Error:", err);
  return c.json(
    {
      error: "Internal Server Error",
      message: err.message,
      timestamp: new Date().toISOString(),
    },
    500
  );
});

app.notFound((c) => {
  return c.json(
    {
      error: "Not Found",
      message: "The requested endpoint does not exist",
      available_endpoints: ["/", "/health", "/chat", "/credits", "/docs"],
    },
    404
  );
});

const port = Number(process.env.PORT || Bun.env.PORT || 8080);

console.log(`🚀 FronsAI Backend starting on port ${port}`);
console.log(`📚 API Documentation: http://localhost:${port}/docs`);

export default {
  port,
  fetch: app.fetch,
};
