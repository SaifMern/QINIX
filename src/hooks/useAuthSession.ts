import { useEffect } from "react";
import type { NavigateFunction } from "react-router-dom";
import { authService } from "@/services/authService";

interface UseAuthSessionOptions {
  isResetMode: boolean;
  nextPath: string | null;
  navigate: NavigateFunction;
  onPasswordRecovery: () => void;
}

function redirectAfterAuthentication(nextPath: string | null, navigate: NavigateFunction) {
  if (nextPath) {
    window.location.href = nextPath;
    return;
  }

  navigate("/dashboard");
}

export function getSafeNextPath(value: string | null): string | null {
  return value?.startsWith("/") && !value.startsWith("//") ? value : null;
}

export function useAuthSession({
  isResetMode,
  nextPath,
  navigate,
  onPasswordRecovery,
}: UseAuthSessionOptions) {
  useEffect(() => {
    let active = true;

    void authService.getSession().then(({ data }) => {
      if (active && data.session && !isResetMode) {
        redirectAfterAuthentication(nextPath, navigate);
      }
    });

    const { data } = authService.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        onPasswordRecovery();
        return;
      }

      if (session && !isResetMode) {
        redirectAfterAuthentication(nextPath, navigate);
      }
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [isResetMode, navigate, nextPath, onPasswordRecovery]);
}
