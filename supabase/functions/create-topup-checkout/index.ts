import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

import { getCorsHeaders } from "../_shared/cors.ts";

const logStep = (step: string, details?: Record<string, unknown>) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[CREATE-TOPUP-CHECKOUT] ${step}${detailsStr}`);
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

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    // Authenticate user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header provided");

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    if (userError || !userData?.user?.email) throw new Error("User not authenticated");
    const user = userData.user;
    logStep("User authenticated", { userId: user.id, email: user.email });

    // Get org (super admins → Demo Company)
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
    if (!orgId) throw new Error("No organization found");
    logStep("Found organization", { orgId });

    // Parse body
    const { topup_product_id } = await req.json();
    if (!topup_product_id) throw new Error("topup_product_id is required");

    // Get topup product
    const { data: product, error: productError } = await supabaseClient
      .from("topup_products")
      .select("*")
      .eq("id", topup_product_id)
      .eq("active", true)
      .single();

    if (productError || !product) throw new Error("Invalid topup product");
    if (!product.stripe_price_id) throw new Error("Topup product not configured with Stripe price");
    logStep("Topup product found", { product: product.id, priceId: product.stripe_price_id });

    const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });

    // Check for existing Stripe customer
    const customers = await stripe.customers.list({ email: user.email, limit: 1 });
    let customerId: string | undefined;
    if (customers.data.length > 0) {
      customerId = customers.data[0].id;
    }

    // Current month key
    const monthKey = new Date().toISOString().slice(0, 7); // YYYY-MM

    const origin = req.headers.get("origin") || "https://qinix.com";
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      customer_email: customerId ? undefined : user.email,
      line_items: [{ price: product.stripe_price_id, quantity: 1 }],
      mode: "payment",
      success_url: `${origin}/dashboard/billing?topup_success=1`,
      cancel_url: `${origin}/dashboard/billing?topup_canceled=1`,
      metadata: {
        org_id: orgId,
        topup_product_id: topup_product_id,
        month_yyyymm: monthKey,
        topup_amount: String(product.amount),
        topup_type: product.type,
      },
    });

    logStep("Checkout session created", { sessionId: session.id });

    return new Response(JSON.stringify({ url: session.url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR", { message: errorMessage });
    return new Response(JSON.stringify({ error: "Failed to create checkout session" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
