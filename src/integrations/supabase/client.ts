import { createClient } from "@supabase/supabase-js";
import { runtimeConfig } from "@/config/runtimeConfig";
import type { Database } from "./types";

if (!runtimeConfig.supabase.isConfigured) {
  throw new Error("QINIX Supabase public configuration is missing.");
}

export { isSupabaseConfigured } from "./config";

export const supabase = createClient<Database>(
  runtimeConfig.supabase.url,
  runtimeConfig.supabase.publishableKey,
  {
    auth: {
      storage: typeof window !== "undefined" ? window.localStorage : undefined,
      persistSession: typeof window !== "undefined",
      autoRefreshToken: typeof window !== "undefined",
      detectSessionInUrl: typeof window !== "undefined",
    },
  },
);
