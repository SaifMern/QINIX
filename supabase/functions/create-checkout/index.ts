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

// Plan price mapping (monthly + yearly)
const PLAN_PRICES: Record<string, { monthly: string; yearly: string }> = {
  starter: {
    monthly: "price_1SzhaDQgdnMzeMQZWpcDNNQA",
    yearly: "price_1TUmSHQgdnMzeMQZxuzUL25z",
  },
  pro: {
    monthly: "price_1TUmcLQgdnMzeMQZ1HNSPtsc",
    yearly: "price_1TUmSIQgdnMzeMQZabBFajdF",
  },
  business: {
    monthly: "price_1TUmcMQgdnMzeMQZLxdO7M21",
    yearly: "price_1TUmSKQgdnMzeMQZR6iz2PkY",
  },
};

const logStep = (step: string, details?: Record<string, unknown>) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[CREATE-CHECKOUT] ${step}${detailsStr}`);
};

serve(async (req) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_ANON_KEY") ?? ""
  );

  try {
    logStep("Function started");

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY is not set");
    logStep("Stripe key verified");

    // Parse request body
    const { planName, interval } = await req.json();
    if (!planName) throw new Error("Plan name is required");

    const billingInterval: "monthly" | "yearly" =
      interval === "yearly" ? "yearly" : "monthly";
    const planPrices = PLAN_PRICES[planName.toLowerCase()];
    if (!planPrices) throw new Error(`Invalid plan: ${planName}`);
    const priceId = planPrices[billingInterval];
    if (!priceId) throw new Error(`Invalid plan/interval: ${planName}/${billingInterval}`);
    logStep("Plan validated", { planName, interval: billingInterval, priceId });

    // Authenticate user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header provided");

    const token = authHeader.replace("Bearer ", "");
    const { data } = await supabaseClient.auth.getUser(token);
    const user = data.user;
    if (!user?.email) throw new Error("User not authenticated or email not available");
    logStep("User authenticated", { userId: user.id, email: user.email });

    // Initialize Stripe
    const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });

    // Check for existing Stripe customer
    const customers = await stripe.customers.list({ email: user.email, limit: 1 });
    let customerId: string | undefined;
    if (customers.data.length > 0) {
      customerId = customers.data[0].id;
      logStep("Found existing Stripe customer", { customerId });
    }

    // Create checkout session
    const origin = req.headers.get("origin") || "https://qinix.com";
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      customer_email: customerId ? undefined : user.email,
      line_items: [{ price: priceId, quantity: 1 }],
      mode: "subscription",
      success_url: `${origin}/dashboard/billing?success=true`,
      cancel_url: `${origin}/dashboard/billing?canceled=true`,
      subscription_data: {
        metadata: {
          user_id: user.id,
          plan: planName,
          interval: billingInterval,
        },
      },
      metadata: {
        user_id: user.id,
        plan: planName,
        interval: billingInterval,
      },
    });

    logStep("Checkout session created", { sessionId: session.id, url: session.url });

    return new Response(JSON.stringify({ url: session.url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in create-checkout", { message: errorMessage });
    
    // Only expose safe validation errors
    let clientMessage = "Failed to create checkout session";
    if (errorMessage.includes("Plan name is required") || errorMessage.includes("Invalid plan")) {
      clientMessage = "Invalid plan selected";
    }
    
    return new Response(JSON.stringify({ error: clientMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
