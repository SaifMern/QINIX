import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { logger } from "@/lib/logger";
import {
  getSuperAdminStatus,
  subscribeToAuthenticationChanges,
} from "@/services/superAdminService";

type ViewAsRole = "default" | "marketer" | "compliance" | "admin" | "viewer";

interface SuperAdminContextValue {
  isSuperAdmin: boolean;
  viewAsRole: ViewAsRole;
  setViewAsRole: (role: ViewAsRole) => void;
  loading: boolean;
}

const defaultContext: SuperAdminContextValue = {
  isSuperAdmin: false,
  viewAsRole: "default",
  setViewAsRole: () => undefined,
  loading: true,
};

const SuperAdminContext = createContext<SuperAdminContextValue>(defaultContext);

export function useSuperAdmin() {
  return useContext(SuperAdminContext);
}

interface SuperAdminProviderProps {
  children: ReactNode;
}

export function SuperAdminProvider({ children }: SuperAdminProviderProps) {
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [viewAsRole, setViewAsRole] = useState<ViewAsRole>("default");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const refreshStatus = async () => {
      try {
        const status = await getSuperAdminStatus();
        if (active) setIsSuperAdmin(status);
      } catch (error: unknown) {
        logger.error("Unable to determine super-admin status", { error });
        if (active) setIsSuperAdmin(false);
      } finally {
        if (active) setLoading(false);
      }
    };

    void refreshStatus();
    const subscription = subscribeToAuthenticationChanges(() => {
      void refreshStatus();
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <SuperAdminContext.Provider value={{ isSuperAdmin, viewAsRole, setViewAsRole, loading }}>
      {children}
    </SuperAdminContext.Provider>
  );
}

export { SuperAdminContext };
export type { ViewAsRole };
