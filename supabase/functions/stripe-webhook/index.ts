import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

// Stripe webhook is called server-to-server, no browser CORS needed
// Only return minimal headers for the response
const webhookHeaders = {
  'Content-Type': 'application/json',
};

const logStep = (step: string, details?: Record<string, unknown>) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[STRIPE-WEBHOOK] ${step}${detailsStr}`);
};

// Plan + interval mapping based on price IDs
const PRICE_TO_PLAN: Record<string, { plan: string; interval: "monthly" | "yearly" }> = {
  // Monthly
  "price_1SzhaDQgdnMzeMQZWpcDNNQA": { plan: "starter", interval: "monthly" },
  "price_1TUmcLQgdnMzeMQZ1HNSPtsc": { plan: "pro", interval: "monthly" },
  "price_1TUmcMQgdnMzeMQZLxdO7M21": { plan: "business", interval: "monthly" },
  // Yearly
  "price_1TUmSHQgdnMzeMQZxuzUL25z": { plan: "starter", interval: "yearly" },
  "price_1TUmSIQgdnMzeMQZabBFajdF": { plan: "pro", interval: "yearly" },
  "price_1TUmSKQgdnMzeMQZR6iz2PkY": { plan: "business", interval: "yearly" },
};

// Expected charge amounts (in cents, EUR) — must match the public pricing page
const EXPECTED_AMOUNT_CENTS: Record<string, number> = {
  // Monthly
  "price_1SzhaDQgdnMzeMQZWpcDNNQA": 24900,    // Starter €249
  "price_1TUmcLQgdnMzeMQZ1HNSPtsc": 159800,   // Pro €1,598
  "price_1TUmcMQgdnMzeMQZLxdO7M21": 379800,   // Business €3,798
  // Yearly (20% off × 12)
  "price_1TUmSHQgdnMzeMQZxuzUL25z": 239040,   // Starter Yearly €2,390.40
  "price_1TUmSIQgdnMzeMQZabBFajdF": 1534080,  // Pro Yearly €15,340.80
  "price_1TUmSKQgdnMzeMQZR6iz2PkY": 3646080,  // Business Yearly €36,460.80
};

// Plan limits configuration
const PLAN_LIMITS: Record<string, { max_seats: number; max_territories: number; ai_generations_per_month: number; reg_sources_limit: number }> = {
  starter: {
    max_seats: 1,
    max_territories: 1,
    ai_generations_per_month: 100,
    reg_sources_limit: 5,
  },
  pro: {
    max_seats: 5,
    max_territories: 3,
    ai_generations_per_month: 400,
    reg_sources_limit: 10,
  },
  business: {
    max_seats: 20,
    max_territories: 6,
    ai_generations_per_month: 1200,
    reg_sources_limit: 25,
  },
  free: {
    max_seats: 2,
    max_territories: 1,
    ai_generations_per_month: 10,
    reg_sources_limit: 2,
  },
};

const planFromPrice = (priceId: string | undefined | null) =>
  (priceId && PRICE_TO_PLAN[priceId]) || null;

type DiscrepancyRecord = {
  organization_id?: string | null;
  stripe_event_id?: string | null;
  stripe_event_type?: string | null;
  stripe_customer_id?: string | null;
  stripe_subscription_id?: string | null;
  stripe_invoice_id?: string | null;
  stripe_session_id?: string | null;
  price_id?: string | null;
  plan?: string | null;
  interval?: string | null;
  expected_amount_cents?: number | null;
  actual_amount_cents?: number | null;
  currency?: string | null;
  notes?: string | null;
};

async function recordDiscrepancy(
  supabaseClient: ReturnType<typeof createClient>,
  rec: DiscrepancyRecord,
) {
  logStep("⚠️ PRICE DISCREPANCY DETECTED", rec as Record<string, unknown>);
  const { error } = await supabaseClient
    .from("stripe_price_discrepancies")
    .insert(rec);
  if (error) {
    logStep("Failed to insert discrepancy row", { error: error.message });
  }
}

/**
 * Verify a charged amount matches the expected price for a given Stripe price ID.
 * Logs to console + persists to stripe_price_discrepancies when mismatched.
 */
async function verifyChargedAmount(
  supabaseClient: ReturnType<typeof createClient>,
  params: {
    priceId: string | null | undefined;
    actualAmountCents: number | null | undefined;
    currency?: string | null;
    event: Stripe.Event;
    organizationId?: string | null;
    customerId?: string | null;
    subscriptionId?: string | null;
    invoiceId?: string | null;
    sessionId?: string | null;
  },
) {
  const {
    priceId, actualAmountCents, currency, event,
    organizationId, customerId, subscriptionId, invoiceId, sessionId,
  } = params;

  if (!priceId) {
    return; // no price context (e.g. topup, manual invoice)
  }

  const planInfo = PRICE_TO_PLAN[priceId];
  const expected = EXPECTED_AMOUNT_CENTS[priceId];

  const baseRec: DiscrepancyRecord = {
    organization_id: organizationId ?? null,
    stripe_event_id: event.id,
    stripe_event_type: event.type,
    stripe_customer_id: customerId ?? null,
    stripe_subscription_id: subscriptionId ?? null,
    stripe_invoice_id: invoiceId ?? null,
    stripe_session_id: sessionId ?? null,
    price_id: priceId,
    plan: planInfo?.plan ?? null,
    interval: planInfo?.interval ?? null,
    expected_amount_cents: expected ?? null,
    actual_amount_cents: actualAmountCents ?? null,
    currency: currency ?? null,
  };

  if (expected === undefined) {
    await recordDiscrepancy(supabaseClient, {
      ...baseRec,
      notes: "Unknown price ID — not in expected price map",
    });
    return;
  }

  if (actualAmountCents == null) {
    await recordDiscrepancy(supabaseClient, {
      ...baseRec,
      notes: "Charge has no amount (null) but expected " + expected,
    });
    return;
  }

  if (actualAmountCents !== expected) {
    await recordDiscrepancy(supabaseClient, {
      ...baseRec,
      notes: `Amount mismatch: expected ${expected} cents, got ${actualAmountCents} cents`,
    });
    return;
  }

  logStep("Amount verified OK", { priceId, amount: actualAmountCents, plan: planInfo?.plan });
}

serve(async (req) => {
  // Stripe webhooks are server-to-server, no CORS preflight needed
  // But we still handle OPTIONS for completeness
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: webhookHeaders });
  }

  try {
    logStep("Webhook received");

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
    
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY is not set");
    if (!webhookSecret) throw new Error("STRIPE_WEBHOOK_SECRET is not set");

    const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });

    const signature = req.headers.get("stripe-signature");
    if (!signature) throw new Error("No Stripe signature found");

    const body = await req.text();
    let event: Stripe.Event;

    try {
      event = await stripe.webhooks.constructEventAsync(body, signature, webhookSecret);
    } catch (err) {
      logStep("Webhook signature verification failed", { error: (err as Error).message });
      return new Response(JSON.stringify({ error: "Invalid signature" }), {
        headers: webhookHeaders,
        status: 400,
      });
    }

    logStep("Event verified", { type: event.type, id: event.id });

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        logStep("Processing checkout.session.completed", { sessionId: session.id, mode: session.mode });

        // Handle one-time topup payments
        if (session.mode === "payment" && session.metadata?.topup_product_id) {
          const { org_id, topup_product_id, month_yyyymm, topup_amount } = session.metadata;
          const paymentIntentId = session.payment_intent as string;

          if (!org_id || !topup_product_id || !month_yyyymm || !paymentIntentId) {
            logStep("Missing topup metadata, skipping", { metadata: session.metadata });
            break;
          }

          logStep("Processing topup grant", { org_id, topup_product_id, month_yyyymm, paymentIntentId });

          // Idempotent insert (unique constraint on stripe_payment_intent_id)
          const { error: grantError } = await supabaseClient
            .from("topup_grants")
            .insert({
              organization_id: org_id,
              month: month_yyyymm,
              topup_product_id: topup_product_id,
              amount: parseInt(topup_amount || "0"),
              stripe_payment_intent_id: paymentIntentId,
            });

          if (grantError) {
            if (grantError.code === "23505") {
              logStep("Topup grant already exists (idempotent), skipping", { paymentIntentId });
            } else {
              logStep("Error inserting topup grant", { error: grantError.message });
            }
          } else {
            logStep("Topup grant created", { org_id, topup_product_id, amount: topup_amount, month: month_yyyymm });
          }
          break;
        }

        // Handle subscription checkout
        if (session.mode === "subscription" && session.subscription) {
          const subscription = await stripe.subscriptions.retrieve(session.subscription as string);
          const customerId = session.customer as string;
          const customer = await stripe.customers.retrieve(customerId) as Stripe.Customer;
          
          if (!customer.email) {
            logStep("Customer has no email, skipping");
            break;
          }

          // Find the user by email
          const { data: profiles } = await supabaseClient
            .from("profiles")
            .select("id")
            .eq("email", customer.email)
            .limit(1);

          if (profiles && profiles.length > 0) {
            const userId = profiles[0].id;

            // Get user's organization
            const { data: membership } = await supabaseClient
              .from("organization_memberships")
              .select("organization_id")
              .eq("user_id", userId)
              .limit(1);

            if (membership && membership.length > 0) {
              const orgId = membership[0].organization_id;
              const priceId = subscription.items.data[0]?.price.id;
              const planInfo = planFromPrice(priceId);
              const plan = planInfo?.plan || "starter";
              const limits = PLAN_LIMITS[plan] || PLAN_LIMITS.starter;

              // Verify the charged amount matches the expected plan price
              await verifyChargedAmount(supabaseClient, {
                priceId,
                actualAmountCents: session.amount_total ?? subscription.items.data[0]?.price.unit_amount ?? null,
                currency: session.currency ?? subscription.items.data[0]?.price.currency ?? null,
                event,
                organizationId: orgId,
                customerId,
                subscriptionId: subscription.id,
                sessionId: session.id,
              });

              // Upsert subscription record
              const { error: upsertError } = await supabaseClient
                .from("subscriptions")
                .upsert({
                  organization_id: orgId,
                  stripe_customer_id: customerId,
                  stripe_subscription_id: subscription.id,
                  plan: plan,
                  status: subscription.status,
                  current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
                  current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
                  ...limits,
                  updated_at: new Date().toISOString(),
                }, { onConflict: "organization_id" });

              if (upsertError) {
                logStep("Error upserting subscription", { error: upsertError.message });
              } else {
                logStep("Subscription created/updated", { orgId, plan, status: subscription.status });
              }
            }
          }
        }
        break;
      }

      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        logStep("Processing customer.subscription.updated", { subscriptionId: subscription.id });

        const priceId = subscription.items.data[0]?.price.id;
        const planInfo = planFromPrice(priceId);
        const plan = planInfo?.plan || "starter";
        const limits = PLAN_LIMITS[plan] || PLAN_LIMITS.starter;

        const { error: updateError } = await supabaseClient
          .from("subscriptions")
          .update({
            plan: plan,
            status: subscription.status,
            current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
            current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
            ...limits,
            updated_at: new Date().toISOString(),
          })
          .eq("stripe_subscription_id", subscription.id);

        // Verify the price still matches expected amount on every subscription update
        await verifyChargedAmount(supabaseClient, {
          priceId,
          actualAmountCents: subscription.items.data[0]?.price.unit_amount ?? null,
          currency: subscription.items.data[0]?.price.currency ?? null,
          event,
          customerId: subscription.customer as string,
          subscriptionId: subscription.id,
        });

        if (updateError) {
          logStep("Error updating subscription", { error: updateError.message });
        } else {
          logStep("Subscription updated", { subscriptionId: subscription.id, plan, status: subscription.status });
        }
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        logStep("Processing customer.subscription.deleted", { subscriptionId: subscription.id });

        const { error: deleteError } = await supabaseClient
          .from("subscriptions")
          .update({
            status: "canceled",
            plan: "free",
            ...PLAN_LIMITS.free,
            updated_at: new Date().toISOString(),
          })
          .eq("stripe_subscription_id", subscription.id);

        if (deleteError) {
          logStep("Error canceling subscription", { error: deleteError.message });
        } else {
          logStep("Subscription canceled", { subscriptionId: subscription.id });
        }
        break;
      }

      case "invoice.payment_succeeded":
      case "invoice.paid": {
        const invoice = event.data.object as Stripe.Invoice;
        logStep("Invoice payment succeeded", { invoiceId: invoice.id, amount: invoice.amount_paid });

        // Verify each line item's amount against expected pricing
        for (const line of invoice.lines?.data ?? []) {
          const priceId = line.price?.id ?? null;
          if (!priceId) continue;
          await verifyChargedAmount(supabaseClient, {
            priceId,
            actualAmountCents: line.amount, // per-line charged amount
            currency: line.currency ?? invoice.currency,
            event,
            customerId: invoice.customer as string,
            subscriptionId: (invoice.subscription as string) ?? null,
            invoiceId: invoice.id,
          });
        }

        // Update subscription status to active if it was past_due
        if (invoice.subscription) {
          await supabaseClient
            .from("subscriptions")
            .update({
              status: "active",
              updated_at: new Date().toISOString(),
            })
            .eq("stripe_subscription_id", invoice.subscription as string)
            .eq("status", "past_due");
        }
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        logStep("Payment failed", { invoiceId: invoice.id });

        if (invoice.subscription) {
          const { error } = await supabaseClient
            .from("subscriptions")
            .update({
              status: "past_due",
              updated_at: new Date().toISOString(),
            })
            .eq("stripe_subscription_id", invoice.subscription as string);

          if (error) {
            logStep("Error updating subscription to past_due", { error: error.message });
          } else {
            logStep("Subscription marked as past_due");
          }
        }
        break;
      }



      case "invoice.upcoming": {
        const invoice = event.data.object as Stripe.Invoice;
        logStep("Upcoming invoice", { 
          customerId: invoice.customer, 
          amount: invoice.amount_due,
          dueDate: invoice.due_date 
        });
        // Could trigger email notifications here
        break;
      }

      case "customer.subscription.created": {
        const subscription = event.data.object as Stripe.Subscription;
        logStep("Subscription created", { 
          subscriptionId: subscription.id, 
          status: subscription.status 
        });
        // New subscriptions are typically handled via checkout.session.completed
        // This is a fallback for direct API subscription creation
        break;
      }

      case "customer.subscription.paused": {
        const subscription = event.data.object as Stripe.Subscription;
        logStep("Subscription paused", { subscriptionId: subscription.id });

        await supabaseClient
          .from("subscriptions")
          .update({
            status: "paused",
            updated_at: new Date().toISOString(),
          })
          .eq("stripe_subscription_id", subscription.id);
        break;
      }

      case "customer.subscription.resumed": {
        const subscription = event.data.object as Stripe.Subscription;
        logStep("Subscription resumed", { subscriptionId: subscription.id });

        const priceId = subscription.items.data[0]?.price.id;
        const plan = PRICE_TO_PLAN[priceId] || "starter";
        const limits = PLAN_LIMITS[plan] || PLAN_LIMITS.starter;

        await supabaseClient
          .from("subscriptions")
          .update({
            status: subscription.status,
            plan: plan,
            ...limits,
            updated_at: new Date().toISOString(),
          })
          .eq("stripe_subscription_id", subscription.id);
        break;
      }

      case "payment_intent.succeeded": {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        logStep("Payment intent succeeded", { 
          paymentIntentId: paymentIntent.id, 
          amount: paymentIntent.amount 
        });
        break;
      }

      case "payment_intent.payment_failed": {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        logStep("Payment intent failed", { 
          paymentIntentId: paymentIntent.id,
          error: paymentIntent.last_payment_error?.message 
        });
        break;
      }

      case "customer.created": {
        const customer = event.data.object as Stripe.Customer;
        logStep("Customer created", { customerId: customer.id, email: customer.email });
        break;
      }

      case "customer.updated": {
        const customer = event.data.object as Stripe.Customer;
        logStep("Customer updated", { customerId: customer.id });
        break;
      }

      default:
        logStep("Unhandled event type", { type: event.type });
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: webhookHeaders,
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in stripe-webhook", { message: errorMessage });
    return new Response(JSON.stringify({ error: "Webhook processing failed" }), {
      headers: webhookHeaders,
      status: 500,
    });
  }
});
