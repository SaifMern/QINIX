import { useEffect, useRef, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";

type TimeoutDuration = "15m" | "30m" | "1h" | "4h";

const TIMEOUT_MS: Record<TimeoutDuration, number> = {
  "15m": 15 * 60 * 1000,
  "30m": 30 * 60 * 1000,
  "1h": 60 * 60 * 1000,
  "4h": 4 * 60 * 60 * 1000,
};

// Events that indicate user activity
const ACTIVITY_EVENTS = [
  "mousedown",
  "mousemove",
  "keydown",
  "scroll",
  "touchstart",
  "click",
];

export const useSessionTimeout = (timeout: TimeoutDuration | string = "1h") => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const warningRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastActivityRef = useRef<number>(Date.now());

  // Get timeout in milliseconds
  const getTimeoutMs = useCallback(() => {
    const duration = timeout as TimeoutDuration;
    return TIMEOUT_MS[duration] || TIMEOUT_MS["1h"];
  }, [timeout]);

  // Handle logout
  const handleTimeout = useCallback(async () => {
    try {
      await supabase.auth.signOut();
      toast({
        title: "Session expired",
        description: "You have been logged out due to inactivity.",
        variant: "destructive",
      });
      navigate("/auth");
    } catch (error) {
      console.error("Error signing out:", error);
      navigate("/auth");
    }
  }, [navigate, toast]);

  // Show warning before timeout
  const showWarning = useCallback(() => {
    toast({
      title: "Session expiring soon",
      description: "You will be logged out in 1 minute due to inactivity.",
    });
  }, [toast]);

  // Reset activity timer
  const resetTimer = useCallback(() => {
    lastActivityRef.current = Date.now();

    // Clear existing timers
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    if (warningRef.current) {
      clearTimeout(warningRef.current);
    }

    const timeoutMs = getTimeoutMs();
    const warningMs = timeoutMs - 60 * 1000; // Warning 1 minute before timeout

    // Set warning timer (if timeout is greater than 1 minute)
    if (warningMs > 0) {
      warningRef.current = setTimeout(showWarning, warningMs);
    }

    // Set timeout timer
    timeoutRef.current = setTimeout(handleTimeout, timeoutMs);
  }, [getTimeoutMs, handleTimeout, showWarning]);

  // Handle user activity
  const handleActivity = useCallback(() => {
    resetTimer();
  }, [resetTimer]);

  useEffect(() => {
    // Initial timer setup
    resetTimer();

    // Add activity event listeners
    ACTIVITY_EVENTS.forEach((event) => {
      document.addEventListener(event, handleActivity, { passive: true });
    });

    // Listen for visibility changes (tab focus)
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        // Check if session should have expired while tab was hidden
        const now = Date.now();
        const elapsed = now - lastActivityRef.current;
        const timeoutMs = getTimeoutMs();

        if (elapsed >= timeoutMs) {
          handleTimeout();
        } else {
          resetTimer();
        }
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Cleanup
    return () => {
      ACTIVITY_EVENTS.forEach((event) => {
        document.removeEventListener(event, handleActivity);
      });
      document.removeEventListener("visibilitychange", handleVisibilityChange);

      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      if (warningRef.current) {
        clearTimeout(warningRef.current);
      }
    };
  }, [resetTimer, handleActivity, handleTimeout, getTimeoutMs]);

  return {
    resetTimer,
    lastActivity: lastActivityRef.current,
  };
};
