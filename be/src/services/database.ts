import { createClient, SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../types/database";

export class DatabaseService {
  private static instance: DatabaseService;
  private supabase: SupabaseClient<Database>;
  private adminSupabase: SupabaseClient<Database>;

  private constructor() {
    const supabaseUrl = process.env.SUPABASE_URL || Bun.env.SUPABASE_URL;
    const supabaseAnonKey =
      process.env.SUPABASE_ANON_KEY || Bun.env.SUPABASE_ANON_KEY;
    const supabaseServiceKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      Bun.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
      throw new Error("Missing Supabase environment variables");
    }

    this.supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: false,
      },
    });

    this.adminSupabase = createClient<Database>(
      supabaseUrl,
      supabaseServiceKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );
  }

  public static getInstance(): DatabaseService {
    if (!DatabaseService.instance) {
      DatabaseService.instance = new DatabaseService();
    }
    return DatabaseService.instance;
  }

  public getClient(): SupabaseClient<Database> {
    return this.supabase;
  }

  public getAdminClient(): SupabaseClient<Database> {
    return this.adminSupabase;
  }

  public setAuthToken(token: string): void {
    this.supabase.auth.setSession({
      access_token: token,
      refresh_token: "",
    });
  }

  public async verifyToken(token: string) {
    try {
      const {
        data: { user },
        error,
      } = await this.supabase.auth.getUser(token);
      if (error) throw error;
      return user;
    } catch (error) {
      console.error("Token verification failed:", error);
      return null;
    }
  }

  public async healthCheck(): Promise<boolean> {
    try {
      const { error } = await this.adminSupabase
        .from("users")
        .select("count")
        .limit(1);

      return !error;
    } catch (error) {
      console.error("Database health check failed:", error);
      return false;
    }
  }

  public async initialize(): Promise<void> {
    try {
      const isHealthy = await this.healthCheck();
      if (!isHealthy) {
        throw new Error("Database connection failed");
      }
      console.log("Database connection established");
    } catch (error) {
      console.error("Database initialization failed:", error);
      throw error;
    }
  }
}
