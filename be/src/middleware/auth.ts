import type { Context, Next } from 'hono';
import { DatabaseService } from '../services/database';

export interface AuthUser {
  id: string;
  email: string;
  full_name?: string;
}

// Extend Hono context to include user
declare module 'hono' {
  interface ContextVariableMap {
    user: AuthUser;
    userId: string;
  }
}

export class AuthMiddleware {
  private db: DatabaseService;

  constructor() {
    this.db = DatabaseService.getInstance();
  }

  // Extract JWT token from Authorization header
  private extractToken(authHeader: string | undefined): string | null {
    if (!authHeader) return null;

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return null;
    }

    return parts[1];
  }

  // Middleware for optional authentication
  async optionalAuth(c: Context, next: Next) {
    const authHeader = c.req.header('Authorization');
    const token = this.extractToken(authHeader);

    if (token) {
      try {
        const user = await this.db.verifyToken(token);
        if (user) {
          c.set('user', {
            id: user.id,
            email: user.email || '',
            full_name: user.user_metadata?.full_name,
          });
          c.set('userId', user.id);
        }
      } catch (error) {
        console.error('Token verification failed:', error);
        // Continue without authentication for optional auth
      }
    }

    await next();
  }

  // Middleware for required authentication
  async requireAuth(c: Context, next: Next) {
    const authHeader = c.req.header('Authorization');
    const token = this.extractToken(authHeader);

    if (!token) {
      return c.json({ error: 'Authorization token required' }, 401);
    }

    try {
      const user = await this.db.verifyToken(token);
      if (!user) {
        return c.json({ error: 'Invalid or expired token' }, 401);
      }

      c.set('user', {
        id: user.id,
        email: user.email || '',
        full_name: user.user_metadata?.full_name,
      });
      c.set('userId', user.id);

      await next();
    } catch (error) {
      console.error('Authentication failed:', error);
      return c.json({ error: 'Authentication failed' }, 401);
    }
  }

  // Get user ID from context or return default
  getUserId(c: Context): string {
    const userId = c.get('userId');
    if (userId) return userId;

    // Fallback for backward compatibility
    return '00000000-0000-0000-0000-000000000000';
  }

  // Check if user is authenticated
  isAuthenticated(c: Context): boolean {
    return !!c.get('userId');
  }
}

// Create singleton instance
export const authMiddleware = new AuthMiddleware();