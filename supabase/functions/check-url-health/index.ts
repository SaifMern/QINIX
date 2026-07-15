import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getCorsHeaders } from "../_shared/cors.ts";
import { isSafeHttpUrl } from "../_shared/safe-url.ts";
import { checkOrgSubscription, subscriptionRequiredResponse } from "../_shared/subscription.ts";

interface HealthCheckResult {
  sourceId: string;
  sourceName: string;
  url: string;
  status: "ok" | "error" | "timeout";
  statusCode: number | null;
  responseTime: number;
  error?: string;
}

const FAILURE_THRESHOLD = 3; // Flag after 3 consecutive failures

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Authenticate caller
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ success: false, error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userError } = await userClient.auth.getUser();
    if (userError || !userData?.user) {
      return new Response(JSON.stringify({ success: false, error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    const { source_id, persist = true } = await req.json().catch(() => ({}));

    // If a specific source_id is provided, verify caller is a member of its org
    if (source_id) {
      const { data: src } = await supabase
        .from("reg_sources")
        .select("organization_id")
        .eq("id", source_id)
        .maybeSingle();
      if (!src) {
        return new Response(JSON.stringify({ success: false, error: "Source not found" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const { data: isMember } = await supabase.rpc("is_org_member", {
        _user_id: userData.user.id,
        _org_id: src.organization_id,
      });
      if (!isMember) {
        return new Response(JSON.stringify({ success: false, error: "Forbidden" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    } else {
      // Bulk health check should only be runnable by org admins/owners (any org)
      const { data: adminMemberships } = await supabase
        .from("organization_memberships")
        .select("organization_id")
        .eq("user_id", userData.user.id)
        .in("role", ["admin", "owner", "compliance"]);
      if (!adminMemberships || adminMemberships.length === 0) {
        return new Response(JSON.stringify({ success: false, error: "Forbidden" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      // Subscription gate - require at least one of the caller's orgs to have an active paid plan
      let anyActive = false;
      for (const m of adminMemberships) {
        const r = await checkOrgSubscription(m.organization_id);
        if (r.active) { anyActive = true; break; }
      }
      if (!anyActive) {
        return subscriptionRequiredResponse({ active: false, reason: "An active paid subscription is required to run health checks." }, corsHeaders);
      }
    }

    // Source-specific check: also gate by that source's org subscription
    if (source_id) {
      const { data: srcOrg } = await supabase
        .from("reg_sources").select("organization_id").eq("id", source_id).maybeSingle();
      if (srcOrg?.organization_id) {
        const subCheck = await checkOrgSubscription(srcOrg.organization_id);
        if (!subCheck.active) {
          return subscriptionRequiredResponse(subCheck, corsHeaders);
        }
      }
    }

    // Determine caller-scoped orgs for bulk path
    const callerOrgIds: string[] = source_id
      ? []
      : (adminMemberships ?? []).map((m: { organization_id: string }) => m.organization_id);

    // Fetch sources to check (scoped to caller's orgs when no specific source_id)
    let query = supabase
      .from("reg_sources")
      .select("id, name, url, enabled, consecutive_failures, is_flagged, organization_id")
      .eq("enabled", true);

    if (source_id) {
      query = query.eq("id", source_id);
    } else {
      query = query.in("organization_id", callerOrgIds);
    }

    const { data: sources, error: sourcesError } = await query;

    if (sourcesError) {
      throw new Error(`Failed to fetch sources: ${sourcesError.message}`);
    }

    if (!sources || sources.length === 0) {
      return new Response(
        JSON.stringify({ success: true, results: [], summary: { total: 0, healthy: 0, errors: 0, timeouts: 0, flagged: 0, avgResponseTime: 0 } }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Checking health for ${sources.length} sources`);

    // Check each URL in parallel
    const results: HealthCheckResult[] = await Promise.all(
      sources.map(async (source) => {
        const startTime = Date.now();
        
        try {
          if (!isSafeHttpUrl(source.url)) {
            return {
              sourceId: source.id,
              sourceName: source.name,
              url: source.url,
              status: "error" as const,
              statusCode: null,
              responseTime: 0,
              error: "URL not allowed (private/internal address blocked)",
            } as HealthCheckResult;
          }
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

          // Use GET instead of HEAD - many servers don't support HEAD or return different status codes
          const response = await fetch(source.url, {
            method: "GET",
            signal: controller.signal,
            headers: {
              "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
              "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
              "Accept-Language": "en-US,en;q=0.5",
            },
            redirect: "follow", // Follow redirects to get actual status
          });

          clearTimeout(timeoutId);
          const responseTime = Date.now() - startTime;

          // Determine status based on response
          let status: HealthCheckResult["status"] = "ok";
          if (response.status >= 400) {
            status = "error";
          }

          console.log(`${source.name}: ${response.status} (${responseTime}ms)`);

          return {
            sourceId: source.id,
            sourceName: source.name,
            url: source.url,
            status,
            statusCode: response.status,
            responseTime,
          };
        } catch (error) {
          const responseTime = Date.now() - startTime;
          const isTimeout = error.name === "AbortError";

          console.error(`${source.name}: ${isTimeout ? "timeout" : error.message}`);

          return {
            sourceId: source.id,
            sourceName: source.name,
            url: source.url,
            status: isTimeout ? "timeout" : "error",
            statusCode: null,
            responseTime,
            error: isTimeout ? "Request timed out" : error.message,
          };
        }
      })
    );

    // Persist results and update source tracking if enabled
    if (persist) {
      console.log("Persisting health check results...");
      
      // Insert health check records
      const healthChecks = results.map(r => ({
        source_id: r.sourceId,
        checked_at: new Date().toISOString(),
        status: r.status,
        status_code: r.statusCode,
        response_time: r.responseTime,
        error_message: r.error || null,
      }));

      const { error: insertError } = await supabase
        .from("reg_source_health_checks")
        .insert(healthChecks);

      if (insertError) {
        console.error("Failed to insert health checks:", insertError);
      }

      // Update source consecutive failures and flagging
      for (const result of results) {
        const source = sources.find(s => s.id === result.sourceId);
        if (!source) continue;

        let newConsecutiveFailures = source.consecutive_failures || 0;
        let isFlagged = source.is_flagged || false;

        if (result.status === "ok") {
          // Reset on success
          newConsecutiveFailures = 0;
          isFlagged = false;
        } else {
          // Increment failure count
          newConsecutiveFailures++;
          // Flag if threshold reached
          if (newConsecutiveFailures >= FAILURE_THRESHOLD) {
            isFlagged = true;
          }
        }

        const { error: updateError } = await supabase
          .from("reg_sources")
          .update({
            consecutive_failures: newConsecutiveFailures,
            is_flagged: isFlagged,
            last_health_check_at: new Date().toISOString(),
          })
          .eq("id", result.sourceId);

        if (updateError) {
          console.error(`Failed to update source ${source.name}:`, updateError);
        }
      }

      // Cleanup old health checks (older than 30 days)
      try {
        await supabase.rpc("cleanup_old_health_checks");
      } catch (err) {
        console.error("Failed to cleanup old health checks:", err);
      }
    }

    // Calculate summary
    const summary = {
      total: results.length,
      healthy: results.filter((r) => r.status === "ok").length,
      errors: results.filter((r) => r.status === "error").length,
      timeouts: results.filter((r) => r.status === "timeout").length,
      flagged: results.filter((r) => {
        const source = sources.find(s => s.id === r.sourceId);
        return source?.is_flagged || (r.status !== "ok" && (source?.consecutive_failures || 0) + 1 >= FAILURE_THRESHOLD);
      }).length,
      avgResponseTime: results.length > 0 
        ? Math.round(results.reduce((acc, r) => acc + r.responseTime, 0) / results.length)
        : 0,
    };

    console.log(`Health check complete: ${summary.healthy}/${summary.total} healthy, ${summary.flagged} flagged`);

    return new Response(
      JSON.stringify({ success: true, results, summary }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Health check error:", error);
    return new Response(
      JSON.stringify({ success: false, error: "Health check failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
