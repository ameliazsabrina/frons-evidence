import { Hono } from "hono";
import { CreditService } from "../services/credits";
import { authMiddleware } from "../middleware/auth";
import { creditRequestSchema, addCreditsSchema } from "../schemas/chat";

const credits = new Hono();
const creditService = new CreditService();

// Apply optional auth middleware to all credit routes
credits.use('*', authMiddleware.optionalAuth);

credits.get("/", async (c) => {
  try {
    const userId = authMiddleware.getUserId(c) || c.req.query("user_id") || "default";

    const creditInfo = await creditService.getCreditInfoLegacy(userId);

    return c.json({
      success: true,
      data: creditInfo,
    });
  } catch (error) {
    console.error("Credits fetch error:", error);
    return c.json({ error: "Internal server error" }, 500);
  }
});

credits.post("/check", async (c) => {
  try {
    const body = await c.req.json();
    const { user_id = "default", tokens = 1000 } = body;
    const userId = authMiddleware.getUserId(c) || user_id;

    const creditInfo = await creditService.getCreditInfoLegacy(userId);
    const requiredCredits = creditService.calculateTokenCost(tokens);

    return c.json({
      success: true,
      data: {
        user_id: userId,
        credits_remaining: creditInfo.credits_remaining,
        required_credits: requiredCredits,
        sufficient: creditInfo.credits_remaining >= requiredCredits,
      },
    });
  } catch (error) {
    console.error("Credits check error:", error);
    return c.json({ error: "Internal server error" }, 500);
  }
});

credits.post("/add", async (c) => {
  try {
    const body = await c.req.json();
    const validatedData = addCreditsSchema.parse(body);

    const updatedCreditInfo = await creditService.addCredits(
      validatedData.user_id,
      validatedData.amount
    );

    return c.json({
      success: true,
      message: `Successfully added ${validatedData.amount} credits`,
      data: updatedCreditInfo,
    });
  } catch (error) {
    console.error("Add credits error:", error);

    if (error instanceof Error && error.message.includes("parse")) {
      return c.json(
        { error: "Invalid request data", details: error.message },
        400
      );
    }

    return c.json({ error: "Internal server error" }, 500);
  }
});

credits.get("/pricing", async (c) => {
  return c.json({
    success: true,
    data: {
      token_rate: {
        tokens_per_credit: 1000,
        description: "1 credit = 1000 tokens",
      },
      models: {
        "gpt-3.5-turbo": {
          input_cost_per_1k_tokens: 1,
          output_cost_per_1k_tokens: 1,
        },
        "gpt-4": {
          input_cost_per_1k_tokens: 3,
          output_cost_per_1k_tokens: 3,
        },
        "gpt-4-turbo": {
          input_cost_per_1k_tokens: 2,
          output_cost_per_1k_tokens: 2,
        },
      },
      packages: [
        {
          name: "Starter",
          credits: 1000,
          price: "$5",
          description: "Perfect for light usage",
        },
        {
          name: "Pro",
          credits: 5000,
          price: "$20",
          description: "Great for regular users",
        },
        {
          name: "Premium",
          credits: 15000,
          price: "$50",
          description: "Best value for power users",
        },
      ],
    },
  });
});

// Get usage history
credits.get("/usage", async (c) => {
  try {
    const userId = authMiddleware.getUserId(c);
    const limit = parseInt(c.req.query('limit') || '50');

    if (!authMiddleware.isAuthenticated(c)) {
      return c.json({ error: "Authentication required" }, 401);
    }

    const usageHistory = await creditService.getUsageHistory(userId, limit);

    return c.json({
      success: true,
      data: usageHistory,
    });
  } catch (error) {
    console.error("Usage history error:", error);
    return c.json({ error: "Internal server error" }, 500);
  }
});

// Get credit transactions
credits.get("/transactions", async (c) => {
  try {
    const userId = authMiddleware.getUserId(c);
    const limit = parseInt(c.req.query('limit') || '50');

    if (!authMiddleware.isAuthenticated(c)) {
      return c.json({ error: "Authentication required" }, 401);
    }

    const transactions = await creditService.getCreditTransactions(userId, limit);

    return c.json({
      success: true,
      data: transactions,
    });
  } catch (error) {
    console.error("Transactions error:", error);
    return c.json({ error: "Internal server error" }, 500);
  }
});

export { credits };
