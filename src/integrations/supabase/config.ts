/**
 * Supabase public client configuration.
 *
 * Vite environment variables override the bundled public fallback values.
 * The fallback contains only the Supabase project URL/reference and anon
 * publishable key, all of which are public browser credentials by design.
 */
export const SUPABASE_PROJECT_ID =
  import.meta.env.VITE_SUPABASE_PROJECT_ID?.trim() || 'lhylqhvbptoumrbsirhx';

export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL?.trim() || 'https://lhylqhvbptoumrbsirhx.supabase.co';

export const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxoeWxxaHZicHRvdW1yYnNpcmh4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA0ODI0MDMsImV4cCI6MjA4NjA1ODQwM30._BicSg4YcIbrkUImh9LeMiO5Hs0Y7x0TeoJ7PDlStq4';

export const isSupabaseConfigured = Boolean(
  SUPABASE_PROJECT_ID && SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY,
);
