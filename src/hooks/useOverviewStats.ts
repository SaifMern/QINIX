import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

export interface OverviewStats {
  totalSubmissions: number;
  inReview: number;
  changesRequested: number;
  approved: number;
  autoRejected: number;
}

export interface RecentActivityItem {
  id: string;
  action: string;
  territory: string;
  time: string;
  status: string;
}

export const useOverviewStats = () => {
  const [stats, setStats] = useState<OverviewStats>({
    totalSubmissions: 0,
    inReview: 0,
    changesRequested: 0,
    approved: 0,
    autoRejected: 0,
  });
  const [recentActivity, setRecentActivity] = useState<RecentActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data: userData } = await supabase.auth.getUser();
        if (!userData.user) return;

        const { data, error } = await supabase
          .from("review_queue")
          .select(`
            id,
            type,
            status,
            created_at,
            payload_json,
            territory:territories(name)
          `)
          .eq("created_by", userData.user.id)
          .order("created_at", { ascending: false });

        if (error) throw error;

        const items = data || [];

        setStats({
          totalSubmissions: items.length,
          inReview: items.filter((i) => i.status === "in_review").length,
          changesRequested: items.filter((i) => i.status === "changes_requested").length,
          approved: items.filter((i) => i.status === "approved").length,
          autoRejected: items.filter((i) => {
            const payload = i.payload_json as Record<string, any> | null;
            return payload?.autoRejected === true;
          }).length,
        });

        const recent: RecentActivityItem[] = items.slice(0, 5).map((item: any) => {
          const payload = item.payload_json || {};
          const title = payload.summary?.title || payload.headline || payload.headlines?.[0] || `${item.type.replace("_", " ")}`;
          const statusLabel =
            item.status === "approved"
              ? "Approved"
              : item.status === "changes_requested"
              ? "Changes Requested"
              : item.status === "in_review"
              ? "In Review"
              : item.status === "new"
              ? "Pending"
              : item.status;

          return {
            id: item.id,
            action: title,
            territory: item.territory?.name || "Unknown",
            time: format(new Date(item.created_at), "MMM d, h:mm a"),
            status: statusLabel,
          };
        });

        setRecentActivity(recent);
      } catch (err) {
        console.error("Error fetching overview stats:", err);
      } finally {
        setLoading(false);
      }
    };

    fetch();
  }, []);

  return { stats, recentActivity, loading };
};
