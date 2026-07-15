import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export interface SignInCredentials {
  email: string;
  password: string;
}

export interface SignUpCredentials extends SignInCredentials {
  fullName: string;
  emailRedirectTo: string;
  consentGivenAt: string;
}

export const authService = {
  getSession: () => supabase.auth.getSession(),

  onAuthStateChange: (callback: (event: AuthChangeEvent, session: Session | null) => void) =>
    supabase.auth.onAuthStateChange(callback),

  signIn: ({ email, password }: SignInCredentials) =>
    supabase.auth.signInWithPassword({ email, password }),

  signUp: ({ email, password, fullName, emailRedirectTo, consentGivenAt }: SignUpCredentials) =>
    supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo,
        data: {
          full_name: fullName,
          consent_given_at: consentGivenAt,
        },
      },
    }),

  requestPasswordReset: (email: string, redirectTo: string) =>
    supabase.auth.resetPasswordForEmail(email, { redirectTo }),

  updatePassword: (password: string) => supabase.auth.updateUser({ password }),
};
