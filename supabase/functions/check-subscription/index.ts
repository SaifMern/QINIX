import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

// CORS configuration with origin validation
const ALLOWED_ORIGINS = [
  'https://id-preview--854a92eb-f024-43e8-a3b9-c7ca520d0dc9.lovable.app',
  'https://qinix.com',
  'https://www.qinix.com',
];

function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return false;
  if (ALLOWED_ORIGINS.includes(origin)) return true;
  if (origin.match(/^https:\/\/[a-z0-9-]+--[a-f0-9-]+\.lovable\.app$/)) return true;
  if (origin.match(/^https:\/\/[a-f0-9-]+\.lovableproject\.com$/)) return true;
  if (origin.match(/^https:\/\/[a-z0-9-]+(?:-[a-z0-9-]+)*\.vercel\.app$/)) return true;
  if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) return true;
  return false;
}

function getCorsHeaders(origin: string | null): Record<string, string> {
  const allowedOrigin = isAllowedOrigin(origin) ? origin! : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Credentials': 'true',
  };
}

const logStep = (step: string, details?: Record<string, unknown>) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[CHECK-SUBSCRIPTION] ${step}${detailsStr}`);
};

// Plan mapping based on price IDs
const PRICE_TO_PLAN: Record<string, string> = {
  "price_1SyNoLQgdnMzeMQZ3Z3p1nz7": "starter",
  "price_1SyNq3QgdnMzeMQZK2adkxrK": "pro",
  "price_1TUmcMQgdnMzeMQZLxdO7M21": "business",
};

// Plan limits configuration
const PLAN_LIMITS: Record<string, { max_seats: number; max_territories: number; ai_generations_per_month: number; reg_sources_limit: number; monitored_pages_per_month: number }> = {
  starter: {
    max_seats: 1,
    max_territories: 1,
    ai_generations_per_month: 100,
    reg_sources_limit: 5,
    monitored_pages_per_month: 2000,
  },
  pro: {
    max_seats: 5,
    max_territories: 3,
    ai_generations_per_month: 400,
    reg_sources_limit: 10,
    monitored_pages_per_month: 8000,
  },
  business: {
    max_seats: 20,
    max_territories: 6,
    ai_generations_per_month: 1200,
    reg_sources_limit: 25,
    monitored_pages_per_month: 35000,
  },
  enterprise: {
    max_seats: 9999,
    max_territories: 9999,
    ai_generations_per_month: 3000,
    reg_sources_limit: 9999,
    monitored_pages_per_month: 150000,
  },
  free: {
    max_seats: 1,
    max_territories: 1,
    ai_generations_per_month: 10,
    reg_sources_limit: 2,
    monitored_pages_per_month: 100,
  },
};

serve(async (req) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep("Function started");

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY is not set");
    logStep("Stripe key verified");

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header provided");
    logStep("Authorization header found");

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    if (userError || !userData?.user?.email) {
      logStep("No authenticated user, returning free tier", { error: userError?.message });
      return new Response(JSON.stringify({
        subscribed: false,
        plan: "free",
        status: null,
        limits: PLAN_LIMITS.free,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }
    const user = userData.user;
    logStep("User authenticated", { userId: user.id, email: user.email });

    // Get user's organization — super admins always route to Demo Company.
    const DEMO_COMPANY_ORG_ID = "a1b2c3d4-e5f6-7890-abcd-ef1234567890";
    let orgId: string | null = null;
    try {
      const { data: isSuper } = await supabaseClient.rpc("is_super_admin", { _user_id: user.id });
      if (isSuper === true) orgId = DEMO_COMPANY_ORG_ID;
    } catch (_) { /* ignore */ }
    if (!orgId) {
      const { data: membership } = await supabaseClient
        .from("organization_memberships")
        .select("organization_id")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();
      orgId = membership?.organization_id ?? null;
    }

    if (!orgId) {
      logStep("No organization found for user");
      return new Response(JSON.stringify({ 
        subscribed: false, 
        plan: "free",
        status: null,
        limits: PLAN_LIMITS.free
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    logStep("Found organization", { orgId });

    const DEMO_ORG_ID = DEMO_COMPANY_ORG_ID;

    // Demo Company is a permanent enterprise account — never sync from Stripe.
    if (orgId === DEMO_ORG_ID) {
      logStep("Demo Company detected — forcing permanent enterprise plan");
      const demoEnd = new Date(Date.now() + 100 * 365 * 24 * 60 * 60 * 1000).toISOString();
      await supabaseClient
        .from("subscriptions")
        .upsert({
          organization_id: orgId,
          plan: "enterprise",
          plan_slug: "enterprise",
          status: "active",
          stripe_customer_id: null,
          stripe_subscription_id: null,
          current_period_start: new Date().toISOString(),
          current_period_end: demoEnd,
          max_seats: 9999,
          max_territories: 9999,
          ai_generations_per_month: 999999999,
          reg_sources_limit: 9999,
          monitored_pages_per_month: 999999999,
          updated_at: new Date().toISOString(),
        }, { onConflict: "organization_id" });
      return new Response(JSON.stringify({
        subscribed: true,
        plan: "enterprise",
        status: "active",
        subscription_end: demoEnd,
        limits: PLAN_LIMITS.enterprise,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });
    
    // Check if customer exists in Stripe
    const customers = await stripe.customers.list({ email: user.email, limit: 1 });
    
    if (customers.data.length === 0) {
      logStep("No Stripe customer found, returning free tier");
      
      // Upsert free tier in database
      await supabaseClient
        .from("subscriptions")
        .upsert({
          organization_id: orgId,
          plan: "free",
          plan_slug: "free",
          status: null,
          stripe_customer_id: null,
          stripe_subscription_id: null,
          current_period_start: null,
          current_period_end: null,
          ...PLAN_LIMITS.free,
          updated_at: new Date().toISOString(),
        }, { onConflict: "organization_id" });

      return new Response(JSON.stringify({ 
        subscribed: false, 
        plan: "free",
        status: null,
        limits: PLAN_LIMITS.free
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const customerId = customers.data[0].id;
    logStep("Found Stripe customer", { customerId });

    // Get active subscriptions
    const subscriptions = await stripe.subscriptions.list({
      customer: customerId,
      status: "active",
      limit: 1,
    });

    let subscribed = false;
    let plan = "free";
    let status: string | null = null;
    let subscriptionEnd: string | null = null;
    let subscriptionStart: string | null = null;
    let stripeSubscriptionId: string | null = null;

    if (subscriptions.data.length > 0) {
      const subscription = subscriptions.data[0];
      subscribed = true;
      status = subscription.status;
      stripeSubscriptionId = subscription.id;
      subscriptionStart = new Date(subscription.current_period_start * 1000).toISOString();
      subscriptionEnd = new Date(subscription.current_period_end * 1000).toISOString();
      
      const priceId = subscription.items.data[0]?.price.id;
      plan = PRICE_TO_PLAN[priceId] || "starter";
      
      logStep("Active subscription found", { 
        subscriptionId: subscription.id, 
        plan, 
        status,
        endDate: subscriptionEnd 
      });
    } else {
      // Check for past_due or other non-active subscriptions
      const allSubs = await stripe.subscriptions.list({
        customer: customerId,
        limit: 1,
      });

      if (allSubs.data.length > 0) {
        const subscription = allSubs.data[0];
        status = subscription.status;
        stripeSubscriptionId = subscription.id;
        const priceId = subscription.items.data[0]?.price.id;
        plan = PRICE_TO_PLAN[priceId] || "free";
        subscriptionStart = new Date(subscription.current_period_start * 1000).toISOString();
        subscriptionEnd = new Date(subscription.current_period_end * 1000).toISOString();
        
        logStep("Found non-active subscription", { status, plan });
      } else {
        logStep("No subscriptions found");
      }
    }

    const limits = PLAN_LIMITS[plan] || PLAN_LIMITS.free;

    // Update subscription in database
    const { error: upsertError } = await supabaseClient
      .from("subscriptions")
      .upsert({
        organization_id: orgId,
        stripe_customer_id: customerId,
        stripe_subscription_id: stripeSubscriptionId,
        plan: plan,
        plan_slug: plan,
        status: status,
        current_period_start: subscriptionStart,
        current_period_end: subscriptionEnd,
        ...limits,
        updated_at: new Date().toISOString(),
      }, { onConflict: "organization_id" });

    if (upsertError) {
      logStep("Error upserting subscription", { error: upsertError.message });
    } else {
      logStep("Subscription synced to database", { orgId, plan, status });
    }

    return new Response(JSON.stringify({
      subscribed,
      plan,
      status,
      subscription_end: subscriptionEnd,
      limits,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in check-subscription", { message: errorMessage });
    return new Response(JSON.stringify({ error: "Failed to check subscription status" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
