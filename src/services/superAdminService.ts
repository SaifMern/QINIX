import { supabase } from "@/integrations/supabase/client";

export async function getSuperAdminStatus(): Promise<boolean> {
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return false;
  }

  const { data, error } = await supabase.rpc("is_super_admin", {
    _user_id: userData.user.id,
  });

  if (error) {
    throw error;
  }

  return data === true;
}

export function subscribeToAuthenticationChanges(callback: () => void) {
  return supabase.auth.onAuthStateChange(callback).data.subscription;
}
