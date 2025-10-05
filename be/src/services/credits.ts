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
        .eq('user_id', parseInt(userId))
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return await this.createInitialCredits(userId);
        }
        throw error;
      }

      return {
        user_id: data.user_id.toString(),
        credits_remaining: parseFloat(data.balance), 
        credits_used: parseFloat(data.total_consumed), 
        total_credits: parseFloat(data.total_purchased), 
        last_updated: new Date(data.updated_at),
      };
    } catch (error) {
      console.error('Error getting credit info:', error);
      throw new Error('Failed to retrieve credit information');
    }
  }

  private async createInitialCredits(userId: string): Promise<CreditInfo> {
    try {
      const { data: userData, error: userError } = await this.db.getAdminClient()
        .from('users')
        .select('id')
        .eq('id', parseInt(userId))
        .single();

      if (userError || !userData) {
        console.warn(`User ${userId} not found in users table. Returning default credits.`);
        return {
          user_id: userId,
          credits_remaining: 1000,
          credits_used: 0,
          total_credits: 1000,
          last_updated: new Date(),
        };
      }

      const { data, error } = await this.db.getAdminClient()
        .from('credits')
        .insert({
          user_id: parseInt(userId),
          balance: 1000, 
          total_purchased: 1000,
          total_consumed: 0,
        })
        .select()
        .single();

      if (error) throw error;

      return {
        user_id: data.user_id.toString(),
        credits_remaining: parseFloat(data.balance),
        credits_used: parseFloat(data.total_consumed),
        total_credits: parseFloat(data.total_purchased),
        last_updated: new Date(data.updated_at),
      };
    } catch (error) {
      console.error('Error creating initial credits:', error);
      return {
        user_id: userId,
        credits_remaining: 1000,
        credits_used: 0,
        total_credits: 1000,
        last_updated: new Date(),
      };
    }
  }

  async deductCredits(userId: string, amount: number, description?: string): Promise<boolean> {
    try {
      const creditInfo = await this.getCreditInfo(userId);

      if (creditInfo.credits_remaining === 1000 && creditInfo.credits_used === 0) {
        console.warn(`Simulating credit deduction for non-existent user ${userId}`);
        return creditInfo.credits_remaining >= amount;
      }

      const { data, error } = await this.db.getAdminClient()
        .rpc('deduct_credits', {
          p_user_id: parseInt(userId),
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
          p_user_id: parseInt(userId),
          p_amount: amount,
          p_description: description || 'Credits purchase',
        });

      if (error) throw error;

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
        .from('ai_usage') 
        .insert({
          user_id: parseInt(userId),
          query: `Conversation: ${conversationId}`, 
          query_type: 'chat',
          model,
          tokens_used: totalTokens, 
          credits_deducted: creditsDeducted,
          response: '', 
          response_length: 0,
          processing_time_ms: 0,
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
        .from('ai_usage') 
        .select('*')
        .eq('user_id', parseInt(userId))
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
        .eq('user_id', parseInt(userId))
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

  async getCreditInfoLegacy(userId: string = "1"): Promise<CreditInfo> {
    return this.getCreditInfo(userId);
  }
}