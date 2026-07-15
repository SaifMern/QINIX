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

    // Verify user with anon client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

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

    // Use service role to delete all user data and then the auth user
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    // 1. Delete user's review comments
    await adminClient.from("review_comments").delete().eq("user_id", userId);

    // 2. Delete user's notifications
    await adminClient.from("notifications").delete().eq("user_id", userId);

    // 3. Delete quiz shares (shared_by or shared_with)
    await adminClient.from("training_quiz_shares").delete().eq("shared_by", userId);
    await adminClient.from("training_quiz_shares").delete().eq("shared_with", userId);

    // 4. Delete quiz results
    await adminClient.from("training_quiz_results").delete().eq("user_id", userId);

    // 5. Nullify review_queue created_by and assigned_to references
    await adminClient.from("review_queue").update({ created_by: null }).eq("created_by", userId);
    await adminClient.from("review_queue").update({ assigned_to: null }).eq("assigned_to", userId);

    // 6. Delete team memberships
    await adminClient.from("team_memberships").delete().eq("user_id", userId);

    // 7. Delete organization memberships
    await adminClient.from("organization_memberships").delete().eq("user_id", userId);

    // 8. Delete user status
    await adminClient.from("user_status").delete().eq("user_id", userId);

    // 9. Delete profile
    await adminClient.from("profiles").delete().eq("id", userId);

    // 10. Delete the auth user (cascades remaining FK references)
    const { error: deleteError } = await adminClient.auth.admin.deleteUser(userId);
    if (deleteError) {
      console.error("Error deleting auth user:", deleteError);
      return new Response(JSON.stringify({ error: "Failed to delete account" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("delete-account error:", err);
    return new Response(JSON.stringify({ error: "An unexpected error occurred" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
