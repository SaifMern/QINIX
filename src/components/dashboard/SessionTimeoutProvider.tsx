import { useEffect, useState } from "react";
import { useSessionTimeout } from "@/hooks/useSessionTimeout";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentOrganizationId } from "@/lib/currentOrganization";

interface SessionTimeoutProviderProps {
  children: React.ReactNode;
}

export const SessionTimeoutProvider = ({ children }: SessionTimeoutProviderProps) => {
  const [sessionTimeout, setSessionTimeout] = useState<string>("1h");
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    // Check auth state
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setIsAuthenticated(!!session);

      if (session) {
        const orgId = await getCurrentOrganizationId();
        if (orgId) {
          const { data: settings } = await supabase
            .from("organization_settings")
            .select("session_timeout")
            .eq("organization_id", orgId)
            .maybeSingle();

          if (settings?.session_timeout) {
            setSessionTimeout(settings.session_timeout);
          }
        }
      }
    };

    checkAuth();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setIsAuthenticated(!!session);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Only enable session timeout when authenticated
  useSessionTimeout(isAuthenticated ? sessionTimeout : "24h");

  return <>{children}</>;
};
