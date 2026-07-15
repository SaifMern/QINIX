import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

interface TrainingReview {
  id: string;
  categories: string[];
  completed_at: string | null;
  result_score: number | null;
  result_percentage: number | null;
  shared_with: string;
  shared_with_name: string | null;
  shared_with_email: string;
  status: string;
}

export const useTrainingReviews = () => {
  const [reviews, setReviews] = useState<TrainingReview[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchReviews = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("training_quiz_shares")
        .select(`
          id,
          categories,
          completed_at,
          result_score,
          result_percentage,
          shared_with,
          status,
          profiles!training_quiz_shares_shared_with_fkey (
            full_name,
            email
          )
        `)
        .eq("shared_by", user.id)
        .eq("status", "completed")
        .order("completed_at", { ascending: false });

      if (data) {
        const formattedReviews: TrainingReview[] = data.map(r => ({
          id: r.id,
          categories: r.categories,
          completed_at: r.completed_at,
          result_score: r.result_score,
          result_percentage: r.result_percentage,
          shared_with: r.shared_with,
          shared_with_name: r.profiles?.full_name || null,
          shared_with_email: r.profiles?.email || "",
          status: r.status,
        }));
        setReviews(formattedReviews);
      }
    } catch (error) {
      console.error("Error fetching training reviews:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReviews();

    // Subscribe to realtime updates
    const channel = supabase
      .channel("training-reviews")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "training_quiz_shares",
        },
        () => {
          fetchReviews();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchReviews]);

  const approveReview = async (reviewId: string) => {
    const { error } = await supabase
      .from("training_quiz_shares")
      .update({ status: "approved" })
      .eq("id", reviewId);
    
    if (!error) {
      fetchReviews();
    }
    return { error };
  };

  const rejectReview = async (reviewId: string) => {
    const { error } = await supabase
      .from("training_quiz_shares")
      .update({ status: "rejected" })
      .eq("id", reviewId);
    
    if (!error) {
      fetchReviews();
    }
    return { error };
  };

  return { reviews, loading, refetch: fetchReviews, approveReview, rejectReview };
};
