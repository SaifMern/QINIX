// Ad format definitions for format-specific ad generation

export type AdFormatId = "google_ads_search_rsa" | "meta_feed" | "x_post" | "promo_email" | "push_notification" | "sms" | "dsp_display";

export interface AdFormatConstraint {
  field: string;
  maxLength?: number;
  minCount?: number;
  maxCount?: number;
  required: boolean;
}

export interface AdFormat {
  id: AdFormatId;
  name: string;
  description: string;
  constraints: AdFormatConstraint[];
  outputFields: string[];
}

export const AD_FORMATS: AdFormat[] = [
  {
    id: "google_ads_search_rsa",
    name: "Google Ads - Responsive Search Ad (2026)",
    description: "Up to 15 headlines (30 chars) and 4 descriptions (90 chars). 2026 standard includes optional business name and display paths.",
    constraints: [
      { field: "headline", maxLength: 30, minCount: 3, maxCount: 15, required: true },
      { field: "description", maxLength: 90, minCount: 2, maxCount: 4, required: true },
      { field: "business_name", maxLength: 25, required: false },
      { field: "path1", maxLength: 15, required: false },
      { field: "path2", maxLength: 15, required: false },
    ],
    outputFields: ["headlines", "descriptions", "business_name", "path1", "path2"],
  },
  {
    id: "meta_feed",
    name: "Meta Feed Ad (Facebook/Instagram) (2026)",
    description: "Up to 5 primary text variations (≤500 chars) and up to 5 headline variations (≤40 chars), plus one optional description (≤30 chars). Matches Meta Advantage+ creative.",
    constraints: [
      { field: "primary_texts", maxLength: 500, minCount: 1, maxCount: 5, required: true },
      { field: "headlines", maxLength: 40, minCount: 1, maxCount: 5, required: true },
      { field: "description", maxLength: 30, required: false },
    ],
    outputFields: ["primary_texts", "headlines", "description"],
  },
  {
    id: "x_post",
    name: "X (Twitter) Promoted Post (2026)",
    description: "Post text with 280 character limit (standard). X Premium allows longer but ads remain 280.",
    constraints: [
      { field: "post_text", maxLength: 280, required: true },
    ],
    outputFields: ["post_text"],
  },
  {
    id: "promo_email",
    name: "Promotional Email",
    description: "iGaming promo email with subject, preheader, body, bullets, and CTA",
    constraints: [
      { field: "subject", maxLength: 50, required: true },
      { field: "preheader", maxLength: 90, required: true },
      { field: "headline", maxLength: 45, required: true },
      { field: "body", maxLength: 1200, required: true },
      { field: "bullets", minCount: 3, maxCount: 5, required: false },
      { field: "cta_text", maxLength: 30, required: true },
      { field: "cta_url_placeholder", required: true },
      { field: "footer_compliance_line", required: true },
      { field: "secondary_cta_text", maxLength: 30, required: false },
      { field: "secondary_cta_url_placeholder", required: false },
    ],
    outputFields: [
      "subject", "preheader", "headline", "body", "bullets",
      "cta_text", "cta_url_placeholder", "footer_compliance_line",
      "secondary_cta_text", "secondary_cta_url_placeholder",
    ],
  },
  {
    id: "push_notification",
    name: "Push Notification (2026)",
    description: "Mobile/web push with title (≤50) and body (≤178 chars). iOS 16+ expanded notification standard.",
    constraints: [
      { field: "title", maxLength: 50, required: true },
      { field: "body", maxLength: 178, required: true },
      { field: "cta_url_placeholder", required: false },
    ],
    outputFields: ["title", "body", "cta_url_placeholder"],
  },
  {
    id: "sms",
    name: "SMS Message (2026)",
    description: "Single-segment SMS with 160 GSM character limit. Concatenated SMS supports up to 765 chars (5 segments).",
    constraints: [
      { field: "message", maxLength: 160, required: true },
      { field: "opt_out_text", required: true },
    ],
    outputFields: ["message", "opt_out_text"],
  },
  {
    id: "dsp_display",
    name: "DSP Display Ad (Programmatic) (2026)",
    description: "Programmatic display creative for DSPs (DV360, The Trade Desk, Xandr, StackAdapt). Title up to 30 characters and description up to 90 characters, plus optional advertiser name.",
    constraints: [
      { field: "title", maxLength: 30, required: true },
      { field: "description", maxLength: 90, required: true },
      { field: "advertiser_name", maxLength: 25, required: false },
      { field: "cta_text", maxLength: 15, required: false },
      { field: "cta_url_placeholder", required: false },
    ],
    outputFields: ["title", "description", "advertiser_name", "cta_text", "cta_url_placeholder"],
  },
];

export const getAdFormatById = (id: AdFormatId): AdFormat | undefined => {
  return AD_FORMATS.find((f) => f.id === id);
};

// Format-specific output type interfaces
export interface GoogleRSAOutput {
  headlines: string[];
  descriptions: string[];
  business_name?: string;
  path1?: string;
  path2?: string;
}

export interface MetaFeedOutput {
  primary_texts: string[];
  headlines: string[];
  description?: string;
}

export interface XPostOutput {
  post_text: string;
}

export interface PromoEmailOutput {
  subject: string;
  preheader: string;
  headline: string;
  body: string;
  bullets?: string[];
  cta_text: string;
  cta_url_placeholder: string;
  footer_compliance_line: string;
  secondary_cta_text?: string;
  secondary_cta_url_placeholder?: string;
}

export interface PushNotificationOutput {
  title: string;
  body: string;
  cta_url_placeholder?: string;
}

export interface SMSOutput {
  message: string;
  opt_out_text: string;
}

export interface DSPDisplayOutput {
  title: string;
  description: string;
  advertiser_name?: string;
  cta_text?: string;
  cta_url_placeholder?: string;
}

export type FormatSpecificOutput = GoogleRSAOutput | MetaFeedOutput | XPostOutput | PromoEmailOutput | PushNotificationOutput | SMSOutput | DSPDisplayOutput;
