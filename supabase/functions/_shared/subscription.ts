// Shared server-side subscription gate.
// Returns true only if the org has an active paid (or enterprise/comp) subscription.
// Use a service-role client so this bypasses RLS and is consistent across functions.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const PAID_PLANS = new Set(["starter", "pro", "business", "enterprise"]);
const ACTIVE_STATUSES = new Set(["active", "trialing", "past_due"]);

export interface SubscriptionCheckResult {
  active: boolean;
  reason?: string;
  plan?: string | null;
  status?: string | null;
}

export async function checkOrgSubscription(
  organizationId: string,
): Promise<SubscriptionCheckResult> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  // Super admin bypass: if any member of this org is a super admin,
  // treat the org as having unlimited access (no subscription required).
  try {
    const { data: memberships } = await admin
      .from("organization_memberships")
      .select("user_id")
      .eq("organization_id", organizationId);
    const userIds = (memberships ?? []).map((m: { user_id: string }) => m.user_id);
    if (userIds.length > 0) {
      const { data: superRoles } = await admin
        .from("super_admins")
        .select("user_id")
        .in("user_id", userIds)
        .limit(1);
      if (superRoles && superRoles.length > 0) {
        return { active: true, plan: "super_admin", status: "active" };
      }
    }
  } catch (e) {
    console.warn("[subscription-gate] super admin bypass check failed:", (e as Error).message);
  }

  const { data, error } = await admin
    .from("subscriptions")
    .select("plan, plan_slug, status, current_period_end, stripe_subscription_id")
    .eq("organization_id", organizationId)
    .maybeSingle();

  if (error) {
    console.error("[subscription-gate] lookup error:", error.message);
    return { active: false, reason: "Unable to verify subscription" };
  }
  if (!data) {
    return { active: false, reason: "No active subscription found for this organization" };
  }

  const plan = (data.plan_slug ?? data.plan ?? "").toString().toLowerCase();
  const status = (data.status ?? "").toString().toLowerCase();

  if (!ACTIVE_STATUSES.has(status)) {
    return { active: false, reason: `Subscription is ${status || "inactive"}`, plan, status };
  }
  if (!PAID_PLANS.has(plan)) {
    return { active: false, reason: "A paid plan is required for this action", plan, status };
  }
  if (data.current_period_end) {
    const end = new Date(data.current_period_end as string).getTime();
    if (Number.isFinite(end) && end < Date.now()) {
      return { active: false, reason: "Subscription period has ended", plan, status };
    }
  }
  return { active: true, plan, status };
}

export function subscriptionRequiredResponse(
  result: SubscriptionCheckResult,
  corsHeaders: Record<string, string>,
): Response {
  return new Response(
    JSON.stringify({
      error: result.reason ?? "Active paid subscription required",
      code: "subscription_required",
    }),
    { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } },
  );
}
