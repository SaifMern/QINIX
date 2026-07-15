// Mock data for the Social Media Hub (will be replaced with DB state)
import { AD_CHANNELS } from "./adChannels";

// Re-export types and helpers from adChannels for convenience
export type { AdChannel } from "./adChannels";
export { AD_CHANNELS, getSocialMediaPlatforms } from "./adChannels";

// Initialize mock connections based on AD_CHANNELS
export const MOCK_CONNECTIONS: Record<string, { connected: boolean; lastSync?: string }> = 
  Object.fromEntries(
    AD_CHANNELS.map((channel) => [
      channel.id,
      channel.id === "google" || channel.id === "meta"
        ? { connected: true, lastSync: channel.id === "google" ? "2 hours ago" : "1 hour ago" }
        : { connected: false },
    ])
  );

// Mock approved ads ready for deployment
export interface ApprovedAd {
  id: string;
  headline: string;
  body: string;
  score: number;
  territory: string;
  channel: string;
  channelId: string;
  approvedAt: string;
  approvedBy: string;
}

export const MOCK_APPROVED_ADS: ApprovedAd[] = [
  {
    id: "ad-001",
    headline: "Play Responsibly - Win Big",
    body: "Join thousands of players enjoying our certified fair games. 18+ only. BeGambleAware.org",
    score: 94,
    territory: "UK",
    channel: "Meta Ads",
    channelId: "meta",
    approvedAt: "2 hours ago",
    approvedBy: "Sarah Chen",
  },
  {
    id: "ad-002",
    headline: "New Player Bonus Available",
    body: "First deposit matched up to €100. T&Cs apply. Play responsibly. Licensed by MGA.",
    score: 91,
    territory: "Malta",
    channel: "Google Ads",
    channelId: "google",
    approvedAt: "4 hours ago",
    approvedBy: "John Smith",
  },
  {
    id: "ad-003",
    headline: "Live Sports Betting",
    body: "Get the best odds on live sports. Gamble responsibly. 21+. NJ only.",
    score: 88,
    territory: "US-NJ",
    channel: "X Ads",
    channelId: "x",
    approvedAt: "1 day ago",
    approvedBy: "Emily Davis",
  },
];

// Mock deployment history
export interface AdDeployment {
  id: string;
  adId: string;
  adHeadline: string;
  platform: string;
  platformId: string;
  campaignName: string;
  status: "pending" | "live" | "failed" | "paused";
  deployedAt: string;
  deployedBy: string;
  platformLink?: string;
}

export const MOCK_DEPLOYMENTS: AdDeployment[] = [
  {
    id: "dep-001",
    adId: "ad-old-001",
    adHeadline: "Summer Bonus Event",
    platform: "Google Ads",
    platformId: "google",
    campaignName: "UK_Summer_2024",
    status: "live",
    deployedAt: "3 days ago",
    deployedBy: "Mark Wilson",
    platformLink: "https://ads.google.com/campaigns/123",
  },
  {
    id: "dep-002",
    adId: "ad-old-002",
    adHeadline: "Welcome Offer",
    platform: "Meta Ads",
    platformId: "meta",
    campaignName: "Malta_Welcome_Q1",
    status: "live",
    deployedAt: "1 week ago",
    deployedBy: "Sarah Chen",
    platformLink: "https://business.facebook.com/ads/123",
  },
  {
    id: "dep-003",
    adId: "ad-old-003",
    adHeadline: "VIP Program Launch",
    platform: "Google Ads",
    platformId: "google",
    campaignName: "VIP_Launch_UK",
    status: "paused",
    deployedAt: "2 weeks ago",
    deployedBy: "John Smith",
  },
];
