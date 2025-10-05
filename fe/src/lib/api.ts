const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

export interface Conversation {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  created_at: string;
  conversation_id: string;
}

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}

export class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        ...options,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const responseData = await response.json();

      if (responseData.success && responseData.data) {
        return { data: responseData.data };
      }

      return { data: responseData };
    } catch (error) {
      console.error('API request failed:', error);
      return { error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  async getConversations(limit = 50): Promise<ApiResponse<Conversation[]>> {
    return this.request<Conversation[]>(`/chat/conversations?limit=${limit}`);
  }

  async getConversation(id: string): Promise<ApiResponse<Conversation>> {
    return this.request<Conversation>(`/chat/conversations/${id}`);
  }

  async updateConversationTitle(id: string, title: string): Promise<ApiResponse<Conversation>> {
    return this.request<Conversation>(`/chat/conversations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ title }),
    });
  }

  async deleteConversation(id: string): Promise<ApiResponse<void>> {
    return this.request<void>(`/chat/conversations/${id}`, {
      method: 'DELETE',
    });
  }

  async searchConversations(query: string, limit = 20): Promise<ApiResponse<Conversation[]>> {
    return this.request<Conversation[]>(`/chat/conversations/search?q=${encodeURIComponent(query)}&limit=${limit}`);
  }

  async createChat(message: string, conversationId?: string): Promise<ApiResponse<any>> {
    return this.request<any>('/chat', {
      method: 'POST',
      body: JSON.stringify({
        message,
        conversation_id: conversationId,
        user_id: "31",
        model: "gpt-3.5-turbo",
        max_tokens: 1000,
        temperature: 0.7,
      }),
    });
  }

  async getMessages(conversationId: string): Promise<ApiResponse<Message[]>> {
    const response = await this.request<{conversation: Conversation; messages: Message[]}>(`/chat/conversations/${conversationId}`);
    if (response.data?.messages) {
      return { data: response.data.messages };
    }
    return { error: response.error };
  }

  async getCredits(): Promise<ApiResponse<{ credits_remaining: number; credits_used: number; total_credits: number }>> {
    return this.request<{ credits_remaining: number; credits_used: number; total_credits: number }>('/credits');
  }
}

export const apiClient = new ApiClient();