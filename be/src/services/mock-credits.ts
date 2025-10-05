
import type { CreditInfo } from '../types/chat';

export class MockCreditService {
  private mockCredits: Map<string, CreditInfo> = new Map();

  constructor() {
    this.mockCredits.set('1', {
      user_id: '1',
      credits_remaining: 1000.0,
      credits_used: 0.0,
      total_credits: 1000.0,
      last_updated: new Date(),
    });
  }

  async getCreditInfo(userId: string): Promise<CreditInfo> {
    console.log(`[MOCK] Getting credit info for user ${userId}`);

    let credits = this.mockCredits.get(userId);
    if (!credits) {
      credits = await this.createInitialCredits(userId);
    }

    return credits;
  }

  private async createInitialCredits(userId: string): Promise<CreditInfo> {
    console.log(`[MOCK] Creating initial credits for user ${userId}`);

    const credits: CreditInfo = {
      user_id: userId,
      credits_remaining: 1000.0, 
      credits_used: 0.0,
      total_credits: 1000.0,
      last_updated: new Date(),
    };

    this.mockCredits.set(userId, credits);
    return credits;
  }

  async deductCredits(userId: string, amount: number, description?: string): Promise<boolean> {
    console.log(`[MOCK] Deducting ${amount} credits from user ${userId} for: ${description}`);

    const credits = await this.getCreditInfo(userId);

    if (credits.credits_remaining < amount) {
      console.log(`[MOCK] Insufficient credits. Required: ${amount}, Available: ${credits.credits_remaining}`);
      return false;
    }

    credits.credits_remaining -= amount;
    credits.credits_used += amount;
    credits.last_updated = new Date();

    this.mockCredits.set(userId, credits);

    console.log(`[MOCK] Credits deducted successfully. New balance: ${credits.credits_remaining}`);
    return true;
  }

  async addCredits(userId: string, amount: number, description?: string): Promise<CreditInfo> {
    console.log(`[MOCK] Adding ${amount} credits to user ${userId} for: ${description}`);

    const credits = await this.getCreditInfo(userId);

    credits.credits_remaining += amount;
    credits.total_credits += amount;
    credits.last_updated = new Date();

    this.mockCredits.set(userId, credits);

    return credits;
  }

  async logUsage(
    userId: string,
    conversationId: string | null,
    messageId: string | null,
    model: string,
    promptTokens: number,
    completionTokens: number,
    totalTokens: number,
    creditsDeducted: number
  ): Promise<void> {
    console.log(`[MOCK] Logging usage:`, {
      userId,
      conversationId,
      messageId,
      model,
      promptTokens,
      completionTokens,
      totalTokens,
      creditsDeducted,
    });

  }

  calculateTokenCost(tokens: number, model: string = 'gpt-3.5-turbo'): number {

    let costPerToken: number;

    switch (model) {
      case 'gpt-4':
      case 'gpt-4-turbo':
        costPerToken = 0.015; 
        break;
      case 'gpt-3.5-turbo':
      default:
        costPerToken = 0.0005; 
        break;
    }

    const cost = Math.ceil(tokens * costPerToken * 100) / 100; 

    console.log(`[MOCK] Token cost calculation: ${tokens} tokens × ${costPerToken} = ${cost} credits (model: ${model})`);

    return Math.max(cost, 0.01); 
  }

  async getCreditInfoLegacy(userId: string = "1"): Promise<CreditInfo> {
    console.log(`[MOCK] Getting legacy credit info for user ${userId}`);
    return this.getCreditInfo(userId);
  }

  getAllMockData(): Map<string, CreditInfo> {
    return new Map(this.mockCredits);
  }

  resetMockData(): void {
    this.mockCredits.clear();
    this.mockCredits.set('1', {
      user_id: '1',
      credits_remaining: 1000.0,
      credits_used: 0.0,
      total_credits: 1000.0,
      last_updated: new Date(),
    });
  }
}