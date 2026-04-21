import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { env } from '../config/env';

// Service role client - full access for server-side operations
export const supabase: SupabaseClient = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

// Anon client - for user-scoped operations
export const supabaseAnon: SupabaseClient = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_ANON_KEY
);

export default supabase;
