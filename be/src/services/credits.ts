import type { CreditInfo } from '../types/chat';
import { DatabaseService } from './database';

export class CreditService {
  private db: DatabaseService;

  constructor() {
    this.db = DatabaseService.getInstance();
  }

  async getCreditInfo(userId: string): Promise<CreditInfo> {
    try {
      const { data, error } = await this.db.getAdminClient()
        .from('credits')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // No credits record found, create one
          return await this.createInitialCredits(userId);
        }
        throw error;
      }

      return {
        user_id: data.user_id,
        credits_remaining: data.credits_remaining,
        credits_used: data.credits_used,
        total_credits: data.total_credits,
        last_updated: new Date(data.updated_at),
      };
    } catch (error) {
      console.error('Error getting credit info:', error);
      throw new Error('Failed to retrieve credit information');
    }
  }

  private async createInitialCredits(userId: string): Promise<CreditInfo> {
    try {
      const { data, error } = await this.db.getAdminClient()
        .from('credits')
        .insert({
          user_id: userId,
          credits_remaining: 1000,
          credits_used: 0,
          total_credits: 1000,
        })
        .select()
        .single();

      if (error) throw error;

      return {
        user_id: data.user_id,
        credits_remaining: data.credits_remaining,
        credits_used: data.credits_used,
        total_credits: data.total_credits,
        last_updated: new Date(data.updated_at),
      };
    } catch (error) {
      console.error('Error creating initial credits:', error);
      throw new Error('Failed to create initial credits');
    }
  }

  async deductCredits(userId: string, amount: number, description?: string): Promise<boolean> {
    try {
      const { data, error } = await this.db.getAdminClient()
        .rpc('deduct_credits', {
          p_user_id: userId,
          p_amount: amount,
          p_description: description || 'AI API usage',
        });

      if (error) {
        console.error('Error deducting credits:', error);
        return false;
      }

      return data;
    } catch (error) {
      console.error('Error deducting credits:', error);
      return false;
    }
  }

  async addCredits(userId: string, amount: number, description?: string): Promise<CreditInfo> {
    try {
      const { data, error } = await this.db.getAdminClient()
        .rpc('add_credits', {
          p_user_id: userId,
          p_amount: amount,
          p_description: description || 'Credits purchase',
        });

      if (error) throw error;

      // Return updated credit info
      return await this.getCreditInfo(userId);
    } catch (error) {
      console.error('Error adding credits:', error);
      throw new Error('Failed to add credits');
    }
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
    try {
      const { error } = await this.db.getAdminClient()
        .from('usage_logs')
        .insert({
          user_id: userId,
          conversation_id: conversationId,
          message_id: messageId,
          model,
          prompt_tokens: promptTokens,
          completion_tokens: completionTokens,
          total_tokens: totalTokens,
          credits_deducted: creditsDeducted,
        });

      if (error) {
        console.error('Error logging usage:', error);
      }
    } catch (error) {
      console.error('Error logging usage:', error);
    }
  }

  async getUsageHistory(userId: string, limit: number = 50): Promise<any[]> {
    try {
      const { data, error } = await this.db.getAdminClient()
        .from('usage_logs')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error getting usage history:', error);
      return [];
    }
  }

  async getCreditTransactions(userId: string, limit: number = 50): Promise<any[]> {
    try {
      const { data, error } = await this.db.getAdminClient()
        .from('credit_transactions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error getting credit transactions:', error);
      return [];
    }
  }

  calculateTokenCost(tokens: number): number {
    return Math.ceil(tokens / 1000);
  }

  // Legacy method for backward compatibility
  async getCreditInfoLegacy(userId: string = "default"): Promise<CreditInfo> {
    // For users without proper auth, use a default user ID
    if (userId === "default") {
      // Try to find or create a default user in the database
      try {
        return await this.getCreditInfo("00000000-0000-0000-0000-000000000000");
      } catch (error) {
        // Fallback to in-memory for backward compatibility
        return {
          user_id: "default",
          credits_remaining: 1000,
          credits_used: 0,
          total_credits: 1000,
          last_updated: new Date(),
        };
      }
    }
    return this.getCreditInfo(userId);
  }
}