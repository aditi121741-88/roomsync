import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { ENV_CONFIG, isSupabaseConfigured } from '@/constants/env';
import type { Database } from '@/types/database.types';

let cachedClient: SupabaseClient<Database> | null = null;

export function getSupabaseClient(): SupabaseClient<Database> | null {
  if (!isSupabaseConfigured()) {
    return null;
  }

  if (!cachedClient) {
    cachedClient = createClient<Database>(
      ENV_CONFIG.supabaseUrl,
      ENV_CONFIG.supabasePublishableKey,
      {
        auth: {
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: true,
        },
      },
    );
  }

  return cachedClient;
}
