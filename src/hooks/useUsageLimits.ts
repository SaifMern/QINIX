import { useEffect, useRef } from "react";
import { useUsageData } from "./useSubscription";
import { useToast } from "./use-toast";

const WARNING_THRESHOLDS = [0.9, 0.8] as const; // 90%, 80%

/**
 * Hook that provides limit-check functions for gating actions
 * based on the current subscription's usage vs limits.
 * Also fires proactive warnings at 80% and 90% thresholds.
 */
export function useUsageLimits() {
  const { data: usage } = useUsageData();
  const { toast } = useToast();
  const warnedRef = useRef<Set<string>>(new Set());

  // Proactive warnings at 80% and 90% thresholds
  useEffect(() => {
    if (!usage) return;

    const metrics: { key: string; label: string; used: number; limit: number }[] = [
      { key: "aiGenerations", label: "AI generations", ...usage.aiGenerations },
      { key: "seats", label: "team seats", ...usage.seats },
      { key: "territories", label: "territories", ...usage.territories },
      { key: "regSources", label: "regulatory sources", ...usage.regSources },
      { key: "monitoredPages", label: "page scans", ...usage.monitoredPages },
    ];

    for (const metric of metrics) {
      if (metric.limit <= 0) continue;
      const ratio = metric.used / metric.limit;

      for (const threshold of WARNING_THRESHOLDS) {
        const warnKey = `${metric.key}-${threshold}`;
        if (ratio >= threshold && ratio < 1 && !warnedRef.current.has(warnKey)) {
          warnedRef.current.add(warnKey);
          toast({
            title: `${Math.round(threshold * 100)}% of ${metric.label} used`,
            description: `You've used ${metric.used} of ${metric.limit} ${metric.label}. Consider upgrading your plan.`,
          });
          break; // Only show highest threshold warning
        }
      }
    }
     
  }, [usage]);

  const checkLimit = (
    metric: "aiGenerations" | "seats" | "territories" | "regSources" | "monitoredPages",
    actionLabel: string
  ): boolean => {
    if (!usage) return true; // allow if data not loaded yet

    const { used, limit } = usage[metric];
    if (used >= limit) {
      toast({
        title: "Plan limit reached",
        description: `You've used ${used}/${limit} ${actionLabel}. Upgrade your plan or purchase a top-up to continue.`,
        variant: "destructive",
      });
      return false;
    }
    return true;
  };

  return {
    canGenerate: () => checkLimit("aiGenerations", "AI generations this period"),
    canInviteMember: () => checkLimit("seats", "team seats"),
    canAddTerritory: () => checkLimit("territories", "territories"),
    canAddRegSource: () => checkLimit("regSources", "regulatory sources"),
    canMonitorPage: () => checkLimit("monitoredPages", "page scans this period"),
    usage,
  };
}
