// Stripe plan mapping for the Billing page
export const STRIPE_PLANS = {
  starter: {
    monthly: {
      priceId: "price_1SzhaDQgdnMzeMQZWpcDNNQA",
      productId: "prod_TwGLGcU5Z4Ohtk",
    },
    yearly: {
      priceId: "price_1TUmSHQgdnMzeMQZxuzUL25z",
      productId: "prod_UTjwXREhusnnDF",
    },
    // Backward compatibility
    priceId: "price_1SzhaDQgdnMzeMQZWpcDNNQA",
    productId: "prod_TwGLGcU5Z4Ohtk",
  },
  pro: {
    monthly: {
      priceId: "price_1TUmcLQgdnMzeMQZ1HNSPtsc",
      productId: "prod_TxcrnX7HfIrcHR",
    },
    yearly: {
      priceId: "price_1TUmSIQgdnMzeMQZabBFajdF",
      productId: "prod_UTjwz2crvp1nfk",
    },
    priceId: "price_1TUmcLQgdnMzeMQZ1HNSPtsc",
    productId: "prod_TxcrnX7HfIrcHR",
  },
  business: {
    monthly: {
      priceId: "price_1TUmcMQgdnMzeMQZLxdO7M21",
      productId: "prod_TxXpJCvlq3oYE3",
    },
    yearly: {
      priceId: "price_1TUmSKQgdnMzeMQZR6iz2PkY",
      productId: "prod_UTjwtI830woFZ6",
    },
    priceId: "price_1TUmcMQgdnMzeMQZLxdO7M21",
    productId: "prod_TxXpJCvlq3oYE3",
  },
  enterprise: {
    monthly: { priceId: "", productId: "" },
    yearly: { priceId: "", productId: "" },
    priceId: "",
    productId: "",
  },
} as const;

export type StripePlanName = keyof typeof STRIPE_PLANS;
export type BillingInterval = "monthly" | "yearly";
