import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getCorsHeaders } from "../_shared/cors.ts";
import { assertSafeHttpUrl } from "../_shared/safe-url.ts";
import { checkOrgSubscription, subscriptionRequiredResponse } from "../_shared/subscription.ts";

// Extract all <a href="..."> links from raw HTML
function extractLinksFromHtml(html: string, baseUrl: string): string[] {
  const links = new Set<string>();
  const hrefRegex = /<a[^>]+href=["']([^"'#][^"']*)["']/gi;
  let match: RegExpExecArray | null;

  while ((match = hrefRegex.exec(html)) !== null) {
    let href = match[1].trim();
    if (!href || href.startsWith("javascript:") || href.startsWith("mailto:") || href.startsWith("tel:")) continue;
    
    try {
      // Resolve relative URLs against the base
      const resolved = new URL(href, baseUrl).href;
      links.add(resolved);
    } catch {
      // Skip invalid URLs
    }
  }

  return Array.from(links);
}

// Filter links to same-domain, relevant regulatory paths
function filterRelevantLinks(links: string[], parentUrl: string): string[] {
  const parent = new URL(parentUrl);
  const excludePatterns = [
    /\.(css|js|png|jpg|jpeg|gif|svg|ico|woff|woff2|ttf|eot|pdf|zip|rar|mp3|mp4|webm)$/i,
    /\/(login|signup|register|auth|api|admin|wp-admin|wp-content|assets|static|media|search|rss|feed)\//i,
  ];

  return links.filter((link) => {
    try {
      const url = new URL(link);
      // Same domain only
      if (url.hostname !== parent.hostname) return false;
      // Not the parent URL itself
      if (url.pathname === parent.pathname && !url.search) return false;
      // Strip fragments
      if (url.hash) return false;
      // Not excluded patterns
      if (excludePatterns.some((p) => p.test(link))) return false;
      return true;
    } catch {
      return false;
    }
  });
}

// Deduplicate and limit new links, respecting org source limits
async function getNewLinks(
  relevantLinks: string[],
  sourceId: string,
  organizationId: string,
  supabase: any,
  maxToAdd: number
): Promise<{ newLinks: string[]; skippedDuplicates: number }> {
  // Get all org source URLs to avoid duplicates
  const { data: allOrgSources } = await supabase
    .from("reg_sources")
    .select("url")
    .eq("organization_id", organizationId);

  const allOrgUrls = new Set((allOrgSources || []).map((s: any) => s.url));

  const newLinks = relevantLinks.filter((link) => !allOrgUrls.has(link));
  const skippedDuplicates = relevantLinks.length - newLinks.length;

  // Respect the limit
  return {
    newLinks: newLinks.slice(0, maxToAdd),
    skippedDuplicates,
  };
}

// Generate a readable name from a URL path
function nameFromUrl(url: string): string {
  const urlObj = new URL(url);
  const pathParts = urlObj.pathname.split("/").filter(Boolean);
  if (pathParts.length === 0) return urlObj.hostname;
  return pathParts[pathParts.length - 1]
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

const MIN_CUSTOM_LINKS = 3; // If custom extraction finds fewer, try Firecrawl

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const firecrawlKey = Deno.env.get("FIRECRAWL_API_KEY");

    // Authenticate caller
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ success: false, error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userError } = await userClient.auth.getUser();
    if (userError || !userData?.user) {
      return new Response(
        JSON.stringify({ success: false, error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    const { source_id } = await req.json();
    if (!source_id) {
      return new Response(
        JSON.stringify({ success: false, error: "source_id is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Fetch the parent source
    const { data: parentSource, error: sourceError } = await supabase
      .from("reg_sources")
      .select("id, name, url, organization_id, territory_id, frequency")
      .eq("id", source_id)
      .single();

    if (sourceError || !parentSource) {
      return new Response(
        JSON.stringify({ success: false, error: "Source not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify caller can edit knowledge base in this org (admin/owner role)
    const { data: canEdit } = await supabase.rpc("can_edit_kb", {
      _user_id: userData.user.id,
      _org_id: parentSource.organization_id,
    });
    if (!canEdit) {
      return new Response(
        JSON.stringify({ success: false, error: "Forbidden" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Server-side subscription gate - require an active paid plan
    const subCheck = await checkOrgSubscription(parentSource.organization_id);
    if (!subCheck.active) {
      console.warn(`[discover-subpages] Blocked - subscription gate: ${subCheck.reason}`);
      return subscriptionRequiredResponse(subCheck, corsHeaders);
    }

    // Check monitored pages limit (discovered children count as pages, not sources)
    const { data: sub } = await supabase
      .from("subscriptions")
      .select("monitored_pages_per_month")
      .eq("organization_id", parentSource.organization_id)
      .maybeSingle();

    const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
    const { data: pagesUsage } = await supabase
      .from("usage_monitored_pages")
      .select("count")
      .eq("organization_id", parentSource.organization_id)
      .eq("month", currentMonth)
      .maybeSingle();

    // Also count existing auto-discovered children
    const { count: existingChildCount } = await supabase
      .from("reg_sources")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", parentSource.organization_id)
      .eq("auto_discovered", true);

    const pageLimit = sub?.monitored_pages_per_month ?? 2000;
    const pagesUsed = pagesUsage?.count ?? 0;
    const childrenUsed = existingChildCount ?? 0;
    // Children count as pages; cap new additions by remaining page budget
    const maxToAdd = Math.max(0, pageLimit - pagesUsed - childrenUsed);

    if (maxToAdd === 0) {
      return new Response(
        JSON.stringify({ success: false, error: "Monitored pages limit reached. Upgrade your plan or purchase a top-up to continue." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Discovering subpages for: ${parentSource.name} (${parentSource.url})`);
    try {
      assertSafeHttpUrl(parentSource.url);
    } catch (e: any) {
      return new Response(
        JSON.stringify({ error: "INVALID_URL", message: e?.message || "Invalid source URL" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    console.log(`Page budget: used ${pagesUsed} scans + ${childrenUsed} discovered children of ${pageLimit}, can add up to ${maxToAdd}`);

    let relevantLinks: string[] = [];
    let discoveryMethod = "custom";
    let totalDiscovered = 0;

    // Step 1: Try custom HTML fetch + link extraction (free)
    try {
      console.log(`[discover] Trying custom HTML link extraction...`);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);

      const response = await fetch(parentSource.url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.9",
        },
        redirect: "follow",
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (response.ok) {
        const html = await response.text();
        const allLinks = extractLinksFromHtml(html, parentSource.url);
        totalDiscovered = allLinks.length;
        relevantLinks = filterRelevantLinks(allLinks, parentSource.url);
        console.log(`[discover] Custom extraction found ${totalDiscovered} total links, ${relevantLinks.length} relevant`);
      } else {
        console.log(`[discover] Custom fetch failed: HTTP ${response.status}`);
      }
    } catch (err) {
      console.log(`[discover] Custom fetch error: ${err instanceof Error ? err.message : err}`);
    }

    // Step 2: Fall back to Firecrawl Map if custom found too few
    if (relevantLinks.length < MIN_CUSTOM_LINKS && firecrawlKey) {
      console.log(`[discover] Custom found only ${relevantLinks.length} links, falling back to Firecrawl Map...`);
      discoveryMethod = "firecrawl";

      try {
        const mapResponse = await fetch("https://api.firecrawl.dev/v1/map", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${firecrawlKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            url: parentSource.url,
            limit: 100,
            includeSubdomains: false,
          }),
        });

        const mapData = await mapResponse.json();

        if (mapResponse.ok && mapData.success) {
          const firecrawlLinks: string[] = mapData.links || [];
          totalDiscovered = firecrawlLinks.length;
          relevantLinks = filterRelevantLinks(firecrawlLinks, parentSource.url);
          console.log(`[discover] Firecrawl Map found ${totalDiscovered} total links, ${relevantLinks.length} relevant`);
        } else {
          console.error("[discover] Firecrawl Map failed:", mapData);
        }
      } catch (err) {
        console.error("[discover] Firecrawl Map error:", err);
      }
    }

    if (relevantLinks.length === 0) {
      return new Response(
        JSON.stringify({
          success: true,
          discovered: totalDiscovered,
          relevant: 0,
          added: 0,
          skipped_duplicates: 0,
          method: discoveryMethod,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Deduplicate and respect limits
    const { newLinks, skippedDuplicates } = await getNewLinks(
      relevantLinks,
      source_id,
      parentSource.organization_id,
      supabase,
      maxToAdd
    );

    console.log(`${newLinks.length} new links to add (${skippedDuplicates} duplicates skipped)`);

    // Insert new child sources
    if (newLinks.length > 0) {
      const childSources = newLinks.map((url) => ({
        name: nameFromUrl(url),
        url,
        organization_id: parentSource.organization_id,
        territory_id: parentSource.territory_id,
        frequency: parentSource.frequency,
        parent_source_id: source_id,
        auto_discovered: true,
        discovered_at: new Date().toISOString(),
        enabled: true,
      }));

      const { error: insertError } = await supabase
        .from("reg_sources")
        .insert(childSources);

      if (insertError) {
        console.error("Failed to insert child sources:", insertError);
        return new Response(
          JSON.stringify({ success: false, error: `Failed to save discovered sources: ${insertError.message}` }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        discovered: totalDiscovered,
        relevant: relevantLinks.length,
        added: newLinks.length,
        skipped_duplicates: skippedDuplicates,
        method: discoveryMethod,
        capped_by_limit: newLinks.length < (relevantLinks.length - skippedDuplicates),
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Discovery error:", error);
    return new Response(
      JSON.stringify({ success: false, error: "Subpage discovery failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
