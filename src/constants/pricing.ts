export interface Plan {
  name: string;
  slug: string;
  price: string;
  priceValue: number | null;
  period: string;
  description: string;
  features: string[];
  popular?: boolean;
  current?: boolean;
  cta: string;
  limits: PlanLimits;
}

export interface PlanLimits {
  users_max: number | null; // null = unlimited
  territories_max: number | null;
  regulatory_sources_max: number | null;
  monitoring_cadence: string;
  ai_generations_per_month: number;
  monitored_pages_per_month: number;
  audit_retention_days: number;
  formats_enabled: string[];
}

export interface TopUp {
  label: string;
  description: string;
  price: string;
  priceValue: number;
  type: "ai_generations" | "monitored_pages";
  amount: number;
}

export const ALL_FORMATS = [
  "google_ads_search_rsa",
  "meta_feed",
  "x_post",
  "promo_email",
  "push_notification",
  "sms",
  "dsp_display",
];

export const plans: Plan[] = [
  {
    name: "Starter",
    slug: "starter",
    price: "€249",
    priceValue: 249,
    period: "/month",
    description: "For solo compliance marketers",
    cta: "Get Starter",
    popular: false,
    features: [
      "100 AI generations / month",
      "2,000 page scans / month",
      "1 user (solo)",
      "1 territory",
      "5 regulatory sources",
      "Weekly monitoring",
      "All ad formats (Google, Meta, X, Email, Push, SMS)",
      "Conversational AI for compliance — not included (upgrade to Pro)",
      "Audit log (30 days)",
    ],
    limits: {
      users_max: 1,
      territories_max: 1,
      regulatory_sources_max: 5,
      monitoring_cadence: "weekly",
      ai_generations_per_month: 100,
      monitored_pages_per_month: 2000,
      audit_retention_days: 30,
      formats_enabled: ALL_FORMATS,
    },
  },
  {
    name: "Pro",
    slug: "pro",
    price: "€1,598",
    priceValue: 1598,
    period: "/month",
    description: "For growing compliance teams",
    cta: "Upgrade to Pro",
    popular: true,
    features: [
      "400 AI generations / month",
      "8,000 page scans / month",
      "Up to 5 users",
      "3 territories",
      "10 regulatory sources",
      "Weekly monitoring",
      "Review Queue (manual approval required)",
      "Conversational AI for compliance (100 questions / month)",
      "Audit log (90 days)",
    ],
    limits: {
      users_max: 5,
      territories_max: 3,
      regulatory_sources_max: 10,
      monitoring_cadence: "weekly",
      ai_generations_per_month: 400,
      monitored_pages_per_month: 8000,
      audit_retention_days: 90,
      formats_enabled: ALL_FORMATS,
    },
  },
  {
    name: "Business",
    slug: "business",
    price: "€3,798",
    priceValue: 3798,
    period: "/month",
    description: "For scaling organizations",
    cta: "Upgrade",
    popular: false,
    features: [
      "1,200 AI generations / month",
      "35,000 page scans / month",
      "Up to 20 users",
      "6 territories",
      "25 regulatory sources",
      "Weekly + daily for 1 priority territory",
      "Conversational AI for compliance (500 questions / month)",
      "Priority support",
      "Audit log (12 months)",
    ],
    limits: {
      users_max: 20,
      territories_max: 6,
      regulatory_sources_max: 25,
      monitoring_cadence: "weekly_plus_daily",
      ai_generations_per_month: 1200,
      monitored_pages_per_month: 35000,
      audit_retention_days: 365,
      formats_enabled: ALL_FORMATS,
    },
  },
  {
    name: "Enterprise",
    slug: "enterprise",
    price: "From €3,500",
    priceValue: null,
    period: "/month",
    description: "For large regulated organizations",
    cta: "Book a demo",
    popular: false,
    features: [
      "Unlimited users & territories",
      "Unlimited sources (usage-based monitoring)",
      "Daily monitoring + custom frequency",
      "3,000+ AI generations / month included",
      "150,000+ page scans / month included",
      "Unlimited conversational AI for compliance (fair use)",
      "Long-term audit retention",
      "Onboarding + SLA",
      "Optional SSO/SAML",
    ],
    limits: {
      users_max: null,
      territories_max: null,
      regulatory_sources_max: null,
      monitoring_cadence: "daily_custom",
      ai_generations_per_month: 3000,
      monitored_pages_per_month: 150000,
      audit_retention_days: 1825,
      formats_enabled: ALL_FORMATS,
    },
  },
];

export const topUps: TopUp[] = [
  {
    label: "+100 AI generations",
    description: "One-time add-on",
    price: "€79",
    priceValue: 79,
    type: "ai_generations",
    amount: 100,
  },
  {
    label: "+500 AI generations",
    description: "One-time add-on",
    price: "€299",
    priceValue: 299,
    type: "ai_generations",
    amount: 500,
  },
  {
    label: "+10,000 monitored pages",
    description: "One-time add-on",
    price: "€99",
    priceValue: 99,
    type: "monitored_pages",
    amount: 10000,
  },
  {
    label: "+50,000 monitored pages",
    description: "One-time add-on",
    price: "€399",
    priceValue: 399,
    type: "monitored_pages",
    amount: 50000,
  },
  {
    label: "+100 AI questions",
    description: "Conversational AI top-up",
    price: "€19",
    priceValue: 19,
    type: "ai_generations",
    amount: 100,
  },
  {
    label: "+500 AI questions",
    description: "Conversational AI top-up, best value",
    price: "€79",
    priceValue: 79,
    type: "ai_generations",
    amount: 500,
  },
];

// Legacy export for backward compatibility
export const usageData = {
  aiGenerations: { used: 0, limit: 200 },
  territories: { used: 0, limit: 3 },
  seats: { used: 0, limit: 5 },
  regSources: { used: 0, limit: 10 },
};
