import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getCorsHeaders } from "../_shared/cors.ts";

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Verify user
    const anonClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userError } = await anonClient.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = user.id;
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    // Gather all user data
    const [
      profileRes,
      membershipsRes,
      reviewItemsRes,
      reviewCommentsRes,
      quizResultsRes,
      quizSharesRes,
      notificationsRes,
      adRequestsRes,
    ] = await Promise.all([
      adminClient.from("profiles").select("id, email, full_name, avatar_url, consent_given_at, created_at, updated_at").eq("id", userId).single(),
      adminClient.from("organization_memberships").select("organization_id, role, created_at").eq("user_id", userId),
      adminClient.from("review_queue").select("id, type, status, created_at, territory_id, risk_level").eq("created_by", userId),
      adminClient.from("review_comments").select("id, comment, created_at, review_item_id").eq("user_id", userId),
      adminClient.from("training_quiz_results").select("id, quiz_title, score, total_questions, percentage, categories, completed_at").eq("user_id", userId),
      adminClient.from("training_quiz_shares").select("id, status, categories, shared_at, completed_at, result_score, result_percentage").or(`shared_by.eq.${userId},shared_with.eq.${userId}`),
      adminClient.from("notifications").select("id, type, title, message, is_read, created_at").eq("user_id", userId),
      adminClient.from("ad_copy_requests").select("id, product_details, channel, status, created_at").eq("created_by", userId),
    ]);

    const exportData = {
      exported_at: new Date().toISOString(),
      user_id: userId,
      profile: profileRes.data || null,
      organization_memberships: membershipsRes.data || [],
      review_submissions: reviewItemsRes.data || [],
      review_comments: reviewCommentsRes.data || [],
      training_quiz_results: quizResultsRes.data || [],
      training_quiz_shares: quizSharesRes.data || [],
      notifications: notificationsRes.data || [],
      ad_copy_requests: adRequestsRes.data || [],
    };

    return new Response(JSON.stringify(exportData, null, 2), {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="qinix-data-export-${new Date().toISOString().slice(0, 10)}.json"`,
      },
    });
  } catch (err) {
    console.error("export-my-data error:", err);
    return new Response(JSON.stringify({ error: "An unexpected error occurred" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
