import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

interface PendingQuiz {
  id: string;
  categories: string[];
  message: string | null;
  shared_at: string;
  shared_by: string;
  shared_by_name: string | null;
  shared_by_email: string;
  status: string;
}

export const usePendingQuizzes = () => {
  const [pendingQuizzes, setPendingQuizzes] = useState<PendingQuiz[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPendingQuizzes = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("training_quiz_shares")
        .select(`
          id,
          categories,
          message,
          shared_at,
          shared_by,
          status
        `)
        .eq("shared_with", user.id)
        .eq("status", "pending")
        .order("shared_at", { ascending: false });

      if (error) {
        console.error("Error in pending quizzes query:", error);
        return;
      }

      if (data) {
        // Fetch profile info for shared_by users
        const sharedByIds = [...new Set(data.map(q => q.shared_by))];
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("id", sharedByIds);

        const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

        const formattedQuizzes: PendingQuiz[] = data.map(q => {
          const profile = profileMap.get(q.shared_by);
          return {
            id: q.id,
            categories: q.categories,
            message: q.message,
            shared_at: q.shared_at,
            shared_by: q.shared_by,
            shared_by_name: profile?.full_name || null,
            shared_by_email: profile?.email || "",
            status: q.status,
          };
        });
        setPendingQuizzes(formattedQuizzes);
      }
    } catch (error) {
      console.error("Error fetching pending quizzes:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | null = null;

    (async () => {
      await fetchPendingQuizzes();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      channel = supabase
        .channel("pending-quizzes")
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "training_quiz_shares",
            filter: `shared_with=eq.${user.id}`,
          },
          () => {
            fetchPendingQuizzes();
          }
        )
        .subscribe();
    })();

    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, [fetchPendingQuizzes]);

  return { pendingQuizzes, loading, refetch: fetchPendingQuizzes };
};
