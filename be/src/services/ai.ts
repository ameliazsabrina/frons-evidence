import OpenAI from 'openai';

export class AIService {
  private openai: OpenAI;

  constructor(apiKey: string) {
    this.openai = new OpenAI({
      apiKey: apiKey,
    });
  }

  async generateChatCompletion(
    messages: { role: 'user' | 'assistant' | 'system'; content: string }[],
    options: {
      model?: string;
      max_tokens?: number;
      temperature?: number;
    } = {}
  ) {
    const {
      model = 'gpt-3.5-turbo',
      max_tokens = 1000,
      temperature = 0.7,
    } = options;

    try {
      const completion = await this.openai.chat.completions.create({
        model,
        messages,
        max_tokens,
        temperature,
      });

      return {
        content: completion.choices[0]?.message?.content || '',
        usage: completion.usage,
        model: completion.model,
        id: completion.id,
      };
    } catch (error) {
      console.error('OpenAI API Error:', error);
      throw new Error('Failed to generate AI response');
    }
  }

  async generateStreamCompletion(
    messages: { role: 'user' | 'assistant' | 'system'; content: string }[],
    options: {
      model?: string;
      max_tokens?: number;
      temperature?: number;
    } = {}
  ) {
    const {
      model = 'gpt-3.5-turbo',
      max_tokens = 1000,
      temperature = 0.7,
    } = options;

    try {
      const stream = await this.openai.chat.completions.create({
        model,
        messages,
        max_tokens,
        temperature,
        stream: true,
      });

      return stream;
    } catch (error) {
      console.error('OpenAI API Error:', error);
      throw new Error('Failed to generate AI response stream');
    }
  }
}