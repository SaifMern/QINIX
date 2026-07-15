import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

export interface ApprovedAd {
  id: string;
  headline: string;
  body: string;
  score: number;
  territory: string;
  channel: string;
  channelId: string;
  approvedAt: string;
  format?: string;
  headlines?: string[];
  descriptions?: string[];
  primary_text?: string;
  post_text?: string;
  productDetails?: string;
}

export const useApprovedAds = () => {
  const [ads, setAds] = useState<ApprovedAd[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchApprovedAds = async () => {
      try {
        const { data, error } = await supabase
          .from("review_queue")
          .select(`
            id,
            payload_json,
            created_at,
            updated_at,
            territory:territories(name)
          `)
          .eq("type", "ad_copy")
          .eq("status", "approved")
          .order("updated_at", { ascending: false });

        if (error) throw error;

        const mapped: ApprovedAd[] = (data || []).map((item: any) => {
          const p = item.payload_json || {};
          const channelMap: Record<string, string> = {
            google_ads: "google",
            meta: "meta",
            x: "x",
            email: "email",
            push_notification: "push",
            sms: "sms",
          };
          const channelLabelMap: Record<string, string> = {
            google_ads: "Google Ads",
            meta: "Meta Ads",
            x: "X Ads",
            email: "Email",
            push_notification: "Push Notification",
            sms: "SMS",
          };
          const rawChannel = p.channel || "unknown";

          return {
            id: item.id,
            headline: p.headlines?.[0] || p.headline || p.title || p.primary_text?.slice(0, 60) || p.message?.slice(0, 60) || "Approved Ad",
            body: p.body || p.descriptions?.[0] || p.primary_text || p.post_text || p.message || "",
            score: p.score ?? 0,
            territory: item.territory?.name || p.territory || "Unknown",
            channel: channelLabelMap[rawChannel] || rawChannel,
            channelId: channelMap[rawChannel] || rawChannel,
            approvedAt: format(new Date(item.updated_at), "MMM d, yyyy"),
            format: p.format,
            headlines: p.headlines,
            descriptions: p.descriptions,
            primary_text: p.primary_text,
            post_text: p.post_text,
            productDetails: p.productDetails,
          };
        });

        setAds(mapped);
      } catch (error) {
        console.error("Error fetching approved ads:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchApprovedAds();
  }, []);

  return { ads, loading };
};
