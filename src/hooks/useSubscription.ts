import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentOrganizationId } from "@/lib/currentOrganization";
import { useEffect } from "react";

export interface Subscription {
  id: string;
  organization_id: string;
  plan: string | null;
  status: string | null;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  current_period_start: string | null;
  current_period_end: string | null;
  max_seats: number | null;
  max_territories: number | null;
  ai_generations_per_month: number | null;
  reg_sources_limit: number | null;
}

export interface SubscriptionCheckResult {
  subscribed: boolean;
  plan: string;
  status: string | null;
  subscription_end: string | null;
  limits: {
    max_seats: number;
    max_territories: number;
    ai_generations_per_month: number;
    reg_sources_limit: number;
  };
}

export interface UsageMetric {
  used: number;
  limit: number;
  base?: number;
  topups?: number;
}

export interface UsageData {
  aiGenerations: UsageMetric;
  territories: UsageMetric;
  seats: UsageMetric;
  regSources: UsageMetric;
  monitoredPages: UsageMetric;
}

// Check subscription status directly from Stripe
async function checkSubscriptionFromStripe(): Promise<SubscriptionCheckResult> {
  const { data, error } = await supabase.functions.invoke("check-subscription");
  
  if (error) {
    console.error("Error checking subscription:", error);
    throw error;
  }
  
  return data as SubscriptionCheckResult;
}

export function useSubscription() {
  const queryClient = useQueryClient();

  // Sync subscription on mount and periodically
  const syncQuery = useQuery({
    queryKey: ["subscription-sync"],
    queryFn: checkSubscriptionFromStripe,
    staleTime: 60 * 1000, // Consider fresh for 1 minute
    refetchInterval: 60 * 1000, // Refetch every minute
    refetchOnWindowFocus: true,
  });

  // Also sync when URL has success param (returning from Stripe checkout)
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get("success") === "true") {
      // Force refresh subscription status after checkout
      queryClient.invalidateQueries({ queryKey: ["subscription-sync"] });
      queryClient.invalidateQueries({ queryKey: ["subscription"] });
    }
  }, [queryClient]);

  // Get subscription from database (synced by check-subscription)
  const subscriptionQuery = useQuery({
    queryKey: ["subscription"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const orgId = await getCurrentOrganizationId();
      if (!orgId) throw new Error("No organization found");

      const { data: subscription, error: subError } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("organization_id", orgId)
        .maybeSingle();

      if (subError) throw subError;

      return subscription as Subscription | null;
    },
    // Re-fetch after sync completes
    enabled: !syncQuery.isLoading,
  });

  return {
    ...subscriptionQuery,
    isLoading: syncQuery.isLoading || subscriptionQuery.isLoading,
    syncStatus: syncQuery.data,
    refetchSync: syncQuery.refetch,
  };
}

export function useUsageData() {
  return useQuery({
    queryKey: ["usage-data"],
    retry: (failureCount, error) => {
      // Don't retry auth errors
      if (error?.message === "Not authenticated" || error?.message === "No organization found") return false;
      return failureCount < 2;
    },
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const orgId = await getCurrentOrganizationId();
      if (!orgId) throw new Error("No organization found");

      // Super admins get unlimited in-app quotas so they can QA without plan gating
      const { data: isSuperAdmin } = await supabase
        .rpc("is_super_admin", { _user_id: user.id });

      // Get subscription limits
      const { data: subscription } = await supabase
        .from("subscriptions")
        .select("max_seats, max_territories, ai_generations_per_month, reg_sources_limit, monitored_pages_per_month, current_period_start")
        .eq("organization_id", orgId)
        .maybeSingle();

      // Get current usage counts in parallel
      // Only manually-added sources count as "sources"; auto-discovered children count as "pages"
      const [membersResult, territoriesResult, regSourcesResult, discoveredPagesResult] = await Promise.all([
        supabase
          .from("organization_memberships")
          .select("id", { count: "exact", head: true })
          .eq("organization_id", orgId),
        supabase
          .from("organization_territories")
          .select("id", { count: "exact", head: true })
          .eq("organization_id", orgId)
          .eq("enabled", true),
        supabase
          .from("reg_sources")
          .select("id", { count: "exact", head: true })
          .eq("organization_id", orgId)
          .eq("enabled", true)
          .or("auto_discovered.is.null,auto_discovered.eq.false"),
        supabase
          .from("reg_sources")
          .select("id", { count: "exact", head: true })
          .eq("organization_id", orgId)
          .eq("auto_discovered", true),
      ]);

      // Get AI generations count from usage_ai_generations table for current month
      let aiGenerationsUsed = 0;
      const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
      const { data: aiUsageData } = await supabase
        .from("usage_ai_generations")
        .select("count")
        .eq("organization_id", orgId)
        .eq("month", currentMonth)
        .maybeSingle();
      aiGenerationsUsed = aiUsageData?.count || 0;

      // Get monitored pages count for current month
      let monitoredPagesUsed = 0;
      const { data: pagesUsageData } = await supabase
        .from("usage_monitored_pages")
        .select("count")
        .eq("organization_id", orgId)
        .eq("month", currentMonth)
        .maybeSingle();
      monitoredPagesUsed = pagesUsageData?.count || 0;

      // Get topup grants for current month
      const { data: topupGrants } = await supabase
        .from("topup_grants")
        .select("amount, topup_product_id")
        .eq("organization_id", orgId)
        .eq("month", currentMonth);

      let aiTopups = 0;
      let monitorTopups = 0;
      if (topupGrants) {
        for (const grant of topupGrants) {
          // Determine type from product_id prefix
          if (grant.topup_product_id.startsWith("AI_")) {
            aiTopups += grant.amount;
          } else if (grant.topup_product_id.startsWith("MON_")) {
            monitorTopups += grant.amount;
          }
        }
      }

      // Default limits based on common plan tiers
      const baseAiLimit = subscription?.ai_generations_per_month ?? 100;
      const baseMonitoredLimit = subscription?.monitored_pages_per_month ?? 2000;
      const UNLIMITED = 999_999_999;

      const limits = isSuperAdmin
        ? {
            seats: UNLIMITED,
            territories: UNLIMITED,
            aiGenerations: UNLIMITED,
            regSources: UNLIMITED,
            monitoredPages: UNLIMITED,
          }
        : {
            seats: subscription?.max_seats ?? 5,
            territories: subscription?.max_territories ?? 3,
            aiGenerations: baseAiLimit + aiTopups,
            regSources: subscription?.reg_sources_limit ?? 5,
            monitoredPages: baseMonitoredLimit + monitorTopups,
          };

      // Discovered pages count toward monitored pages budget
      const discoveredChildrenCount = discoveredPagesResult.count || 0;
      const totalMonitoredUsed = monitoredPagesUsed + discoveredChildrenCount;

      return {
        aiGenerations: { used: aiGenerationsUsed, limit: limits.aiGenerations, base: baseAiLimit, topups: aiTopups },
        territories: { used: territoriesResult.count || 0, limit: limits.territories },
        seats: { used: membersResult.count || 0, limit: limits.seats },
        regSources: { used: regSourcesResult.count || 0, limit: limits.regSources },
        monitoredPages: { used: totalMonitoredUsed, limit: limits.monitoredPages, base: baseMonitoredLimit, topups: monitorTopups },
      } as UsageData;
    },
  });
}

export function useBillingPeriod() {
  return useQuery({
    queryKey: ["billing-period"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const orgId = await getCurrentOrganizationId();
      if (!orgId) return null;

      const { data: subscription } = await supabase
        .from("subscriptions")
        .select("current_period_end")
        .eq("organization_id", orgId)
        .maybeSingle();

      if (!subscription?.current_period_end) return null;

      const endDate = new Date(subscription.current_period_end);
      const now = new Date();
      const daysRemaining = Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

      return {
        endDate,
        daysRemaining: Math.max(0, daysRemaining),
      };
    },
  });
}
