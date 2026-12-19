import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Creates a Supabase client from explicit config.
 *
 * This module is environment-agnostic (no `dotenv` / `process.env`), so it
 * can run in both the browser (GitHub Pages) and Node. Callers supply the
 * URL and key: the browser uses the publishable key, Node scripts may use
 * the secret key.
 */
export function createSupabaseClient(url: string, key: string): SupabaseClient {
  if (!url || !key) {
    throw new Error(
      'Missing Supabase configuration: both a URL and a key are required.',
    );
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function createBrowserSupabaseClient(
  url: string,
  key: string,
): SupabaseClient {
  if (!url || !key) {
    throw new Error(
      'Missing Supabase configuration: both a URL and a key are required.',
    );
  }
  return createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
}
