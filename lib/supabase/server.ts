import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';

/** Returns true only when real (non-placeholder) Supabase credentials are present on the server. */
export function isSupabaseConfigured(): boolean {
  return (
    supabaseUrl.startsWith('https://') &&
    !supabaseUrl.includes('placeholder') &&
    supabaseServiceKey.length > 20 &&
    !supabaseServiceKey.includes('placeholder')
  );
}

/** 
 * Returns an admin Supabase client using the service-role key (bypasses RLS).
 * Only call this when isSupabaseConfigured() is true.
 */
export function getAdminSupabase() {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase service role is not configured.');
  }
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}


