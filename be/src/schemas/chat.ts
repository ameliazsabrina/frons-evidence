import { z } from 'zod';

export const chatRequestSchema = z.object({
  message: z.string().min(1, 'Message cannot be empty').max(4000, 'Message too long'),
  conversation_id: z.string().optional(),
  model: z.enum(['gpt-3.5-turbo', 'gpt-4', 'gpt-4-turbo']).optional().default('gpt-3.5-turbo'),
  max_tokens: z.number().min(1).max(4000).optional().default(1000),
  temperature: z.number().min(0).max(2).optional().default(0.7),
  user_id: z.string().optional().default('default'),
});

export const creditRequestSchema = z.object({
  user_id: z.string().optional().default('default'),
});

export const addCreditsSchema = z.object({
  user_id: z.string().optional().default('default'),
  amount: z.number().min(1).max(10000),
});

export type ChatRequestData = z.infer<typeof chatRequestSchema>;
export type CreditRequestData = z.infer<typeof creditRequestSchema>;
export type AddCreditsData = z.infer<typeof addCreditsSchema>;