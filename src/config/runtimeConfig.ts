import {
  SUPABASE_PROJECT_ID,
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_URL,
  isSupabaseConfigured,
} from "@/integrations/supabase/config";

export interface RuntimeConfig {
  supabase: {
    projectId: string;
    url: string;
    publishableKey: string;
    isConfigured: boolean;
  };
}

export const runtimeConfig: RuntimeConfig = Object.freeze({
  supabase: Object.freeze({
    projectId: SUPABASE_PROJECT_ID,
    url: SUPABASE_URL,
    publishableKey: SUPABASE_PUBLISHABLE_KEY,
    isConfigured: isSupabaseConfigured,
  }),
});
