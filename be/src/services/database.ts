import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../types/database';

export class DatabaseService {
  private static instance: DatabaseService;
  private supabase: SupabaseClient<Database>;
  private adminSupabase: SupabaseClient<Database>;

  private constructor() {
    const supabaseUrl = process.env.SUPABASE_URL || Bun.env.SUPABASE_URL;
    const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || Bun.env.SUPABASE_ANON_KEY;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || Bun.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
      throw new Error('Missing Supabase environment variables');
    }

    // Client for regular operations (with RLS)
    this.supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: false,
      },
    });

    // Admin client for service operations (bypasses RLS)
    this.adminSupabase = createClient<Database>(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }

  public static getInstance(): DatabaseService {
    if (!DatabaseService.instance) {
      DatabaseService.instance = new DatabaseService();
    }
    return DatabaseService.instance;
  }

  // Get client for user operations (with authentication)
  public getClient(): SupabaseClient<Database> {
    return this.supabase;
  }

  // Get admin client for service operations
  public getAdminClient(): SupabaseClient<Database> {
    return this.adminSupabase;
  }

  // Set auth token for user operations
  public setAuthToken(token: string): void {
    this.supabase.auth.setSession({
      access_token: token,
      refresh_token: '',
    });
  }

  // Verify JWT token and get user
  public async verifyToken(token: string) {
    try {
      const { data: { user }, error } = await this.supabase.auth.getUser(token);
      if (error) throw error;
      return user;
    } catch (error) {
      console.error('Token verification failed:', error);
      return null;
    }
  }

  // Health check
  public async healthCheck(): Promise<boolean> {
    try {
      const { error } = await this.adminSupabase
        .from('users')
        .select('count')
        .limit(1);

      return !error;
    } catch (error) {
      console.error('Database health check failed:', error);
      return false;
    }
  }

  // Initialize database (run migrations if needed)
  public async initialize(): Promise<void> {
    try {
      // This would typically run migrations, but we'll keep it simple for now
      const isHealthy = await this.healthCheck();
      if (!isHealthy) {
        throw new Error('Database connection failed');
      }
      console.log('✅ Database connection established');
    } catch (error) {
      console.error('❌ Database initialization failed:', error);
      throw error;
    }
  }
}