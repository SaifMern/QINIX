import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getCorsHeaders } from "../_shared/cors.ts";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_SCRAPE = 2;

async function firecrawlScrape(url: string, apiKey: string): Promise<string | null> {
  try {
    const r = await fetch("https://api.firecrawl.dev/v2/scrape", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ url, formats: ["markdown"], onlyMainContent: true }),
    });
    if (!r.ok) return null;
    const j = await r.json();
    const md = j?.data?.markdown ?? j?.markdown ?? null;
    return typeof md === "string" ? md.slice(0, 6000) : null;
  } catch {
    return null;
  }
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const lovableKey = Deno.env.get("LOVABLE_API_KEY");
    const firecrawlKey = Deno.env.get("FIRECRAWL_API_KEY");

    if (!lovableKey) {
      return new Response(JSON.stringify({ error: "AI not configured" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData?.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = userData.user.id;

    const body = await req.json();
    const { conversation_id, organization_id, question, history } = body ?? {};
    if (!organization_id || !question || typeof question !== "string" || question.length > 2000) {
      return new Response(JSON.stringify({ error: "Invalid input" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(supabaseUrl, serviceKey);

    // Verify role: compliance/admin/owner
    const { data: hasRole } = await admin.rpc("has_org_role", {
      _user_id: userId,
      _org_id: organization_id,
      _roles: ["compliance", "admin", "owner"],
    });
    if (!hasRole) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // === Quota enforcement: Conversational AI questions ===
    const PLAN_CHAT_QUOTAS: Record<string, number | null> = {
      starter: 0,
      pro: 100,
      business: 500,
      enterprise: null, // unlimited
    };
    const monthKey = new Date().toISOString().slice(0, 7);

    const { data: planSub } = await admin
      .from("subscriptions")
      .select("plan, status, ai_generations_per_month")
      .eq("organization_id", organization_id)
      .maybeSingle();

    const plan = (planSub?.plan as string) || "starter";
    const baseQuota = PLAN_CHAT_QUOTAS[plan] ?? 0;

    // Treat very-high ai_generations_per_month (≥ 100M, used by Demo / super-admin orgs) as unlimited for chat too
    const isUnlimited = (planSub?.ai_generations_per_month ?? 0) >= 100_000_000;

    if (!isUnlimited && baseQuota !== null) {
      // Sum chat top-up grants for current month
      const { data: chatGrants } = await admin
        .from("topup_grants")
        .select("amount, topup_products!inner(type)")
        .eq("organization_id", organization_id)
        .eq("month", monthKey)
        .eq("topup_products.type", "chat");

      const topupTotal = (chatGrants ?? []).reduce(
        (sum: number, g: any) => sum + (g.amount || 0),
        0,
      );
      const totalAllowed = baseQuota + topupTotal;

      const { count: usedCount } = await admin
        .from("usage_chat_questions")
        .select("id", { count: "exact", head: true })
        .eq("organization_id", organization_id)
        .eq("month", monthKey);

      const used = usedCount ?? 0;

      if (used >= totalAllowed) {
        return new Response(
          JSON.stringify({
            error: plan === "starter"
              ? "Conversational AI is not included on the Starter plan. Upgrade to Pro to unlock 100 questions/month, or buy a top-up pack."
              : `You've used all ${totalAllowed} Conversational AI questions for this month. Buy a top-up pack to continue.`,
            code: "chat_quota_exceeded",
            quota: { plan, base: baseQuota, topup: topupTotal, used, total: totalAllowed },
          }),
          {
            status: 402,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }
    }

    // Gather context
    const [sourcesRes, updatesRes, kbRes, territoriesRes, insightsRes, allTerritoriesRes, subRes] = await Promise.all([
      admin.from("reg_sources")
        .select("id, name, url, last_checked_at, territory_id, enabled")
        .eq("organization_id", organization_id)
        .eq("enabled", true)
        .limit(40),
      admin.from("reg_updates")
        .select("id, source_id, summary_json, new_text, detected_at")
        .eq("organization_id", organization_id)
        .order("detected_at", { ascending: false })
        .limit(15),
      admin.from("knowledge_base_docs")
        .select("title, content_text, channel, product_type, territory_id, effective_date")
        .eq("organization_id", organization_id)
        .eq("is_active", true)
        .limit(20),
      admin.from("organization_territories")
        .select("territory_id, territories:territory_id(code, name)")
        .eq("organization_id", organization_id)
        .eq("enabled", true),
      admin.from("regulatory_insights")
        .select("question, answer, upvotes, downvotes")
        .eq("organization_id", organization_id)
        .eq("is_active", true)
        .order("upvotes", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(8),
      admin.from("territories").select("id, code, name").eq("enabled", true),
      admin.from("subscriptions")
        .select("plan, reg_sources_limit, max_territories")
        .eq("organization_id", organization_id)
        .maybeSingle(),
    ]);

    const sources = sourcesRes.data ?? [];
    const updates = updatesRes.data ?? [];
    const kbDocs = kbRes.data ?? [];
    const insights = (insightsRes.data ?? []).filter((i: any) => (i.upvotes - i.downvotes) >= 0);
    const orgTerritories = (territoriesRes.data ?? [])
      .map((t: any) => ({ id: t.territory_id, name: t.territories?.name, code: t.territories?.code }))
      .filter((t: any) => t.name);
    const territories = orgTerritories.map((t: any) => t.name);
    const allTerritories = (allTerritoriesRes.data ?? []) as Array<{ id: string; code: string; name: string }>;
    const sub = subRes.data as any;

    // Detect mentioned territories not yet active for this org
    const orgTerrSet = new Set(orgTerritories.map((t: any) => (t.name || "").toLowerCase()));
    const orgCodeSet = new Set(orgTerritories.map((t: any) => (t.code || "").toLowerCase()));
    const qLower = question.toLowerCase();
    const mentionedMissing = allTerritories.filter((t) => {
      const nameMatch = t.name && qLower.includes(t.name.toLowerCase());
      const codeMatch = t.code && new RegExp(`\\b${t.code.toLowerCase()}\\b`).test(qLower);
      return (nameMatch || codeMatch)
        && !orgTerrSet.has((t.name || "").toLowerCase())
        && !orgCodeSet.has((t.code || "").toLowerCase());
    });

    const sourceLimit = sub?.reg_sources_limit ?? null;
    const territoryLimit = sub?.max_territories ?? null;
    const sourcesAtLimit = sourceLimit !== null && sources.length >= sourceLimit;
    const territoriesAtLimit = territoryLimit !== null && orgTerritories.length >= territoryLimit;

    // Hybrid scrape: top-2 sources whose last_checked_at is older than 7 days (or never)
    const stale = sources
      .filter((s: any) => !s.last_checked_at || (Date.now() - new Date(s.last_checked_at).getTime()) > SEVEN_DAYS_MS)
      .slice(0, MAX_SCRAPE);

    const liveScrapes: { name: string; url: string; content: string }[] = [];
    if (firecrawlKey && stale.length > 0) {
      const results = await Promise.all(stale.map((s: any) => firecrawlScrape(s.url, firecrawlKey)));
      results.forEach((md, i) => {
        if (md) liveScrapes.push({ name: stale[i].name, url: stale[i].url, content: md });
      });
    }

    // Build context
    const sourceList = sources.map((s: any, i: number) =>
      `[S${i + 1}] ${s.name} — ${s.url}${s.last_checked_at ? ` (last checked ${new Date(s.last_checked_at).toISOString().slice(0,10)})` : ""}`
    ).join("\n");

    const updatesText = updates.map((u: any, i: number) => {
      const src = sources.find((s: any) => s.id === u.source_id);
      const summary = u.summary_json?.summary || u.summary_json?.title || (u.new_text ? u.new_text.slice(0, 300) : "");
      return `[U${i + 1}] ${src?.name || "Source"} (${new Date(u.detected_at).toISOString().slice(0,10)}): ${summary}`;
    }).join("\n");

    const kbText = kbDocs.map((d: any, i: number) =>
      `[KB${i + 1}] ${d.title}${d.channel ? ` (${d.channel})` : ""}: ${d.content_text.slice(0, 800)}`
    ).join("\n\n");

    const liveText = liveScrapes.map((s, i) =>
      `[LIVE${i + 1}] ${s.name} — ${s.url}\n${s.content}`
    ).join("\n\n---\n\n");


    const insightsText = insights.map((it: any, i: number) =>
      `[I${i + 1}] (votes ${it.upvotes - it.downvotes}) Q: ${it.question.slice(0, 200)}\nA: ${it.answer.slice(0, 800)}`
    ).join("\n\n");

    const systemPrompt = `You are a regulatory research assistant for an iGaming compliance team.
Answer the user's question in clear plain English, grounded ONLY in the context provided below.

CRITICAL RULES:
- NEVER claim something is "compliant", "approved", or "legal" in absolute terms. Use phrases like "appears to align with", "based on the available sources", "we recommend confirming with legal counsel".
- Always cite your sources inline using the bracketed IDs from the context (e.g. [S2], [U1], [KB3], [LIVE1], [I2]).
- If the context does not contain enough information, say so explicitly and suggest which source the user should check.
- Past Q&A insights ([I*]) are prior team-validated answers — use them only if directly relevant, and re-verify against current sources/updates rather than copying blindly.
- Format your response in markdown with clear structure (headings, bullets where helpful).
- Be concise but thorough.
${mentionedMissing.length > 0 ? `
TERRITORY COVERAGE GAP — IMPORTANT:
The user's question references the following territories that are NOT in this organization's active territories: ${mentionedMissing.map((t) => t.name).join(", ")}.
You MUST end your answer with a clearly-formatted callout titled "⚠️ Coverage gap" that:
1. Names the missing territory/territories.
2. ${territoriesAtLimit ? `States the org has reached its plan's territory limit (${territoryLimit}) and recommends upgrading the plan to add coverage. Link: [Upgrade plan](/dashboard/settings?tab=billing).` : `Recommends adding the territory in [Territories settings](/dashboard/settings?tab=territories) and then adding regulatory sources for it in [Regulatory Monitor](/dashboard/regulatory?tab=sources).`}
3. ${sourcesAtLimit ? `Also notes the org has hit its active-sources limit (${sourceLimit}) and must upgrade to add more. Link: [Upgrade plan](/dashboard/settings?tab=billing).` : `Encourages adding an authoritative source for that territory in [Regulatory Monitor](/dashboard/regulatory?tab=sources).`}
Until then, your answer about that jurisdiction is based on general knowledge only and should be flagged as such.
` : ""}
ORGANIZATION TERRITORIES: ${territories.join(", ") || "none configured"}
ACTIVE SOURCES USAGE: ${sources.length}${sourceLimit !== null ? ` / ${sourceLimit}${sourcesAtLimit ? " (LIMIT REACHED)" : ""}` : ""}
TERRITORY USAGE: ${orgTerritories.length}${territoryLimit !== null ? ` / ${territoryLimit}${territoriesAtLimit ? " (LIMIT REACHED)" : ""}` : ""}

=== ACTIVE REGULATORY SOURCES ===
${sourceList || "None configured."}

=== RECENT REGULATORY UPDATES (monitored) ===
${updatesText || "No recent updates detected."}

=== INTERNAL KNOWLEDGE BASE POLICIES ===
${kbText || "No internal policies on file."}

${insightsText ? `=== TEAM-LEARNED INSIGHTS (prior Q&A) ===\n${insightsText}\n` : ""}
${liveText ? `=== FRESH SOURCE CONTENT (live-scraped) ===\n${liveText}` : ""}`;

    const messages = [
      { role: "system", content: systemPrompt },
      ...(Array.isArray(history) ? history.slice(-10).map((m: any) => ({
        role: m.role === "assistant" ? "assistant" : "user",
        content: String(m.content || "").slice(0, 4000),
      })) : []),
      { role: "user", content: question },
    ];

    const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${lovableKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages,
        stream: false,
      }),
    });

    if (!aiRes.ok) {
      if (aiRes.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded, please try again shortly." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (aiRes.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds in Settings." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await aiRes.text();
      console.error("AI gateway error", aiRes.status, t);
      return new Response(JSON.stringify({ error: "AI gateway error" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Build citations metadata for frontend (including the exact excerpt provided to the model)
    const citations = [
      ...sources.map((s: any, i: number) => ({
        id: `S${i + 1}`,
        label: s.name,
        url: s.url,
        type: "source",
        excerpt: `${s.name} — ${s.url}${s.last_checked_at ? `\nLast checked: ${new Date(s.last_checked_at).toISOString().slice(0,10)}` : ""}`,
      })),
      ...updates.map((u: any, i: number) => {
        const src = sources.find((s: any) => s.id === u.source_id);
        const summary = u.summary_json?.summary || u.summary_json?.title || (u.new_text ? u.new_text.slice(0, 1200) : "");
        return {
          id: `U${i + 1}`,
          label: `Update: ${src?.name || "source"}`,
          url: src?.url,
          type: "update",
          excerpt: `Detected ${new Date(u.detected_at).toISOString().slice(0,10)}\n\n${summary}`,
        };
      }),
      ...kbDocs.map((d: any, i: number) => ({
        id: `KB${i + 1}`,
        label: d.title,
        type: "kb",
        excerpt: `${d.title}${d.channel ? ` — ${d.channel}` : ""}\n\n${(d.content_text || "").slice(0, 1500)}`,
      })),
      ...liveScrapes.map((s, i) => ({
        id: `LIVE${i + 1}`,
        label: `${s.name} (live)`,
        url: s.url,
        type: "live",
        excerpt: s.content.slice(0, 2000),
      })),
      ...insights.map((it: any, i: number) => ({
        id: `I${i + 1}`,
        label: `Team insight (${it.upvotes - it.downvotes >= 0 ? "+" : ""}${it.upvotes - it.downvotes})`,
        type: "insight",
        excerpt: `Q: ${it.question}\n\nA: ${it.answer}`,
      })),
    ];

    const completion = await aiRes.json();
    const answer = String(completion?.choices?.[0]?.message?.content || "");

    if (answer.trim().length > 40 && question.trim().length > 6) {
      const { error: insightError } = await admin.from("regulatory_insights").insert({
        organization_id,
        question: question.slice(0, 1000),
        answer: answer.slice(0, 6000),
        citations: citations as any,
        created_by: userId,
      });
      if (insightError) console.error("insight capture error", insightError);
    }

    // Record usage (best-effort) only on a real answer
    if (answer.trim().length > 0) {
      const { error: usageErr } = await admin.from("usage_chat_questions").insert({
        organization_id,
        user_id: userId,
        month: monthKey,
      });
      if (usageErr) console.error("chat usage insert error", usageErr);
    }

    const encoder = new TextEncoder();
    const sseBody = encoder.encode(
      `data: ${JSON.stringify({ citations })}\n\ndata: ${JSON.stringify({ choices: [{ delta: { content: answer } }] })}\n\ndata: [DONE]\n\n`,
    );

    // Return SSE-shaped output for the existing client without proxying a fragile upstream stream.
    return new Response(sseBody, {
      headers: {
        ...corsHeaders,
        "Content-Type": "text/event-stream",
      },
    });
  } catch (e) {
    console.error("regulatory-chat error", e);
    return new Response(JSON.stringify({ error: "An error occurred. Please try again." }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
