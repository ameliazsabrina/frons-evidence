import { DatabaseService } from './database';
import type { ChatMessage } from '../types/chat';

export interface Conversation {
  id: string;
  user_id: string;
  title: string;
  message_count: number;
  last_message_at: string;
  created_at: string;
  updated_at: string;
}

export interface ConversationMessage {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  model?: string;
  tokens_used: number;
  created_at: string;
}

export class ConversationService {
  private db: DatabaseService;

  constructor() {
    this.db = DatabaseService.getInstance();
  }

  async createConversation(userId: string, title: string = 'New Conversation'): Promise<Conversation> {
    try {
      const { data, error } = await this.db.getAdminClient()
        .from('conversations')
        .insert({
          user_id: userId,
          title,
        })
        .select()
        .single();

      if (error) throw error;

      return {
        id: data.id,
        user_id: data.user_id,
        title: data.title,
        message_count: 0,
        last_message_at: data.created_at,
        created_at: data.created_at,
        updated_at: data.updated_at,
      };
    } catch (error) {
      console.error('Error creating conversation:', error);
      throw new Error('Failed to create conversation');
    }
  }

  async getConversation(conversationId: string, userId: string): Promise<Conversation | null> {
    try {
      const { data, error } = await this.db.getAdminClient()
        .rpc('get_conversations_with_message_count', { p_user_id: userId })
        .eq('id', conversationId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') return null;
        throw error;
      }

      return data;
    } catch (error) {
      console.error('Error getting conversation:', error);
      return null;
    }
  }

  async getUserConversations(userId: string, limit: number = 50): Promise<Conversation[]> {
    try {
      const { data, error } = await this.db.getAdminClient()
        .rpc('get_conversations_with_message_count', { p_user_id: userId });

      if (error) throw error;

      return (data || []).slice(0, limit);
    } catch (error) {
      console.error('Error getting user conversations:', error);
      return [];
    }
  }

  async updateConversationTitle(conversationId: string, userId: string, title: string): Promise<boolean> {
    try {
      const { error } = await this.db.getAdminClient()
        .from('conversations')
        .update({ title })
        .eq('id', conversationId)
        .eq('user_id', userId);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error updating conversation title:', error);
      return false;
    }
  }

  async deleteConversation(conversationId: string, userId: string): Promise<boolean> {
    try {
      const { error } = await this.db.getAdminClient()
        .from('conversations')
        .delete()
        .eq('id', conversationId)
        .eq('user_id', userId);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error deleting conversation:', error);
      return false;
    }
  }

  async addMessage(
    conversationId: string,
    role: 'user' | 'assistant' | 'system',
    content: string,
    model?: string,
    tokensUsed: number = 0
  ): Promise<ConversationMessage> {
    try {
      const { data, error } = await this.db.getAdminClient()
        .from('messages')
        .insert({
          conversation_id: conversationId,
          role,
          content,
          model,
          tokens_used: tokensUsed,
        })
        .select()
        .single();

      if (error) throw error;

      return {
        id: data.id,
        conversation_id: data.conversation_id,
        role: data.role as 'user' | 'assistant' | 'system',
        content: data.content,
        model: data.model || undefined,
        tokens_used: data.tokens_used,
        created_at: data.created_at,
      };
    } catch (error) {
      console.error('Error adding message:', error);
      throw new Error('Failed to add message');
    }
  }

  async getConversationMessages(
    conversationId: string,
    userId: string,
    limit: number = 100
  ): Promise<ConversationMessage[]> {
    try {
      // First verify the user owns this conversation
      const conversation = await this.getConversation(conversationId, userId);
      if (!conversation) {
        throw new Error('Conversation not found or access denied');
      }

      const { data, error } = await this.db.getAdminClient()
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true })
        .limit(limit);

      if (error) throw error;

      return (data || []).map(msg => ({
        id: msg.id,
        conversation_id: msg.conversation_id,
        role: msg.role as 'user' | 'assistant' | 'system',
        content: msg.content,
        model: msg.model || undefined,
        tokens_used: msg.tokens_used,
        created_at: msg.created_at,
      }));
    } catch (error) {
      console.error('Error getting conversation messages:', error);
      return [];
    }
  }

  async searchConversations(userId: string, query: string, limit: number = 20): Promise<Conversation[]> {
    try {
      const { data, error } = await this.db.getAdminClient()
        .from('conversations')
        .select('*')
        .eq('user_id', userId)
        .ilike('title', `%${query}%`)
        .order('updated_at', { ascending: false })
        .limit(limit);

      if (error) throw error;

      // Convert to Conversation format with message count
      const conversations = await Promise.all(
        (data || []).map(async (conv) => {
          const { data: msgData } = await this.db.getAdminClient()
            .from('messages')
            .select('count')
            .eq('conversation_id', conv.id);

          return {
            id: conv.id,
            user_id: conv.user_id,
            title: conv.title,
            message_count: msgData?.length || 0,
            last_message_at: conv.updated_at,
            created_at: conv.created_at,
            updated_at: conv.updated_at,
          };
        })
      );

      return conversations;
    } catch (error) {
      console.error('Error searching conversations:', error);
      return [];
    }
  }

  // Convert ChatMessage to ConversationMessage format
  async addChatMessage(
    conversationId: string,
    message: ChatMessage,
    model?: string
  ): Promise<ConversationMessage> {
    return this.addMessage(
      conversationId,
      message.role,
      message.content,
      model,
      0 // tokens will be calculated separately
    );
  }

  // Get messages in ChatMessage format for API compatibility
  async getChatMessages(conversationId: string, userId: string): Promise<ChatMessage[]> {
    const messages = await this.getConversationMessages(conversationId, userId);

    return messages.map(msg => ({
      id: msg.id,
      role: msg.role,
      content: msg.content,
      timestamp: new Date(msg.created_at),
    }));
  }
}