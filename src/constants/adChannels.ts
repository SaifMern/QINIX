// Unified advertising channel definitions used across Ad Generator and Social Media Hub
export interface AdChannel {
  id: string;
  name: string;
  shortName: string;
  description: string;
  icon: string;
  category: "search" | "social" | "video" | "native" | "programmatic" | "email" | "push" | "sms";
  requiredFields: string[];
  docsUrl: string;
}

export const AD_CHANNELS: AdChannel[] = [
  {
    id: "google",
    name: "Google Ads",
    shortName: "Google Ads",
    description: "Search, Display, and YouTube campaigns",
    icon: "🔍",
    category: "search",
    requiredFields: ["Developer Token", "Customer ID"],
    docsUrl: "https://developers.google.com/google-ads/api/docs/get-started/introduction",
  },
  {
    id: "meta",
    name: "Meta (Facebook/Instagram)",
    shortName: "Meta Ads",
    description: "Facebook and Instagram campaigns",
    icon: "📘",
    category: "social",
    requiredFields: ["Access Token", "Ad Account ID"],
    docsUrl: "https://developers.facebook.com/docs/marketing-apis/get-started",
  },
  {
    id: "x",
    name: "X (Twitter)",
    shortName: "X Ads",
    description: "Twitter/X promoted posts and campaigns",
    icon: "𝕏",
    category: "social",
    requiredFields: ["API Key", "API Secret", "Access Token"],
    docsUrl: "https://developer.x.com/en/docs/twitter-ads-api/getting-started",
  },
  {
    id: "tiktok",
    name: "TikTok",
    shortName: "TikTok Ads",
    description: "Short-form video advertising",
    icon: "🎵",
    category: "video",
    requiredFields: ["Access Token", "Advertiser ID"],
    docsUrl: "https://business-api.tiktok.com/portal/docs",
  },
  {
    id: "youtube",
    name: "YouTube",
    shortName: "YouTube Ads",
    description: "Video ads via Google Ads",
    icon: "▶️",
    category: "video",
    requiredFields: ["Developer Token", "Customer ID"],
    docsUrl: "https://developers.google.com/google-ads/api/docs/get-started/introduction",
  },
  {
    id: "taboola",
    name: "Taboola",
    shortName: "Taboola",
    description: "Native content discovery network",
    icon: "📰",
    category: "native",
    requiredFields: ["Client ID", "Client Secret"],
    docsUrl: "https://developers.taboola.com/backstage-api/docs",
  },
  {
    id: "teads",
    name: "Teads",
    shortName: "Teads",
    description: "Video and display advertising",
    icon: "🎬",
    category: "native",
    requiredFields: ["API Key", "Advertiser ID"],
    docsUrl: "https://support.teads.com/",
  },
  {
    id: "sportsradar",
    name: "Sportsradar",
    shortName: "Sportsradar",
    description: "Sports betting and iGaming ads",
    icon: "⚽",
    category: "programmatic",
    requiredFields: ["API Key", "Publisher ID"],
    docsUrl: "https://developer.sportradar.com/",
  },
  {
    id: "display",
    name: "Display Network",
    shortName: "Display",
    description: "Programmatic display advertising",
    icon: "🖼️",
    category: "programmatic",
    requiredFields: ["API Key", "Network ID"],
    docsUrl: "https://developers.google.com/google-ads/api/docs/get-started/introduction",
  },
  {
    id: "email",
    name: "Email (Promotional)",
    shortName: "Email",
    description: "Promotional emails for iGaming campaigns",
    icon: "📧",
    category: "email",
    requiredFields: ["ESP API Key"],
    docsUrl: "",
  },
  {
    id: "push",
    name: "Push Notification",
    shortName: "Push",
    description: "Mobile and web push notifications",
    icon: "🔔",
    category: "push",
    requiredFields: ["Push Service API Key"],
    docsUrl: "",
  },
  {
    id: "sms",
    name: "SMS",
    shortName: "SMS",
    description: "Text message campaigns",
    icon: "💬",
    category: "sms",
    requiredFields: ["SMS Provider API Key"],
    docsUrl: "",
  },
];

// Helper to get channels for Ad Generator dropdown
export const getAdGeneratorChannels = () =>
  AD_CHANNELS.map((c) => ({ id: c.id, name: c.name }));

// Helper to get platforms for Social Media Hub
export const getSocialMediaPlatforms = () =>
  AD_CHANNELS.map((c) => ({
    id: c.id,
    name: c.shortName,
    description: c.description,
    icon: c.icon,
    category: c.category,
    requiredFields: c.requiredFields,
    docsUrl: c.docsUrl,
  }));
