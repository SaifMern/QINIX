// Analyze the operational impact of a regulatory update.
// Given a reg_updates row, find affected KB docs + review_queue items,
// use LLM to rank them, and create a remediation_plan with items.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "https://deno.land/x/zod@v3.23.8/mod.ts";
import { getCorsHeaders } from "../_shared/cors.ts";

const LOVABLE_AI_URL = "https://ai.gateway.lovable.dev/v1";
const CHAT_MODEL = "google/gemini-3-flash-preview";
const EMBED_MODEL = "openai/text-embedding-3-small";

const uuid = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
const BodySchema = z.object({
  reg_update_id: uuid,
  organization_id: uuid,
});

interface Candidate {
  entity_type: "kb_doc" | "review_item";
  entity_id: string;
  title: string;
  snippet: string;
  base_similarity?: number;
}

interface Ranked {
  entity_type: string;
  entity_id: string;
  impact_reason: string;
  suggested_action: string;
  proposed_revision?: string;
  ai_confidence: number;
}

async function embed(text: string, apiKey: string): Promise<number[]> {
  const res = await fetch(`${LOVABLE_AI_URL}/embeddings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ model: EMBED_MODEL, input: text.slice(0, 8000) }),
  });
  if (!res.ok) throw new Error(`embed failed ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data.data[0].embedding;
}

async function llmRank(
  regSummary: string,
  candidates: Candidate[],
  apiKey: string,
): Promise<{ plan: { title: string; summary: string; severity: string }; items: Ranked[] }> {
  const sys = `You analyze how a regulatory change affects a company's existing knowledge base and marketing campaigns.

CRITICAL RULES:
- Never claim absolute legal compliance. Use phrasing like "appears to require review" or "likely affected".
- Only flag items with a genuine, specific link to the change. Skip weak matches.
- Return valid JSON only.`;

  const user = `REGULATORY CHANGE:
${regSummary}

CANDIDATE ITEMS (may be affected):
${JSON.stringify(candidates, null, 2)}

Return JSON:
{
  "plan": {
    "title": "short title of the remediation plan",
    "summary": "1-2 sentence summary of what changed and why action is needed",
    "severity": "low" | "medium" | "high" | "critical"
  },
  "items": [
    {
      "entity_type": "kb_doc" | "review_item",
      "entity_id": "uuid from candidate",
      "impact_reason": "why this item is affected (1-2 sentences)",
      "suggested_action": "concrete next step",
      "proposed_revision": "optional: suggested new wording",
      "ai_confidence": 0.0 to 1.0
    }
  ]
}`;

  const res = await fetch(`${LOVABLE_AI_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: CHAT_MODEL,
      messages: [
        { role: "system", content: sys },
        { role: "user", content: user },
      ],
      response_format: { type: "json_object" },
    }),
  });
  if (!res.ok) throw new Error(`llm rank failed ${res.status}: ${await res.text()}`);
  const data = await res.json();
  const content = data.choices?.[0]?.message?.content ?? "{}";
  return JSON.parse(content);
}

serve(async (req) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) throw new Error("LOVABLE_API_KEY not set");

    const parsed = BodySchema.safeParse(await req.json());
    if (!parsed.success) {
      return new Response(
        JSON.stringify({ error: parsed.error.flatten().fieldErrors }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    const { reg_update_id, organization_id } = parsed.data;

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // 1. Load the reg update
    const { data: regUpdate, error: ruErr } = await supabase
      .from("reg_updates")
      .select("id, organization_id, source_id, summary_json, new_text, previous_text")
      .eq("id", reg_update_id)
      .eq("organization_id", organization_id)
      .maybeSingle();
    if (ruErr) throw ruErr;
    if (!regUpdate) {
      return new Response(JSON.stringify({ error: "reg_update not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const sj = (regUpdate.summary_json ?? {}) as Record<string, unknown>;
    const regSummary = [
      sj.title ?? "",
      sj.summary ?? "",
      sj.change_type ? `Change: ${sj.change_type}` : "",
      regUpdate.new_text ? `New: ${String(regUpdate.new_text).slice(0, 1500)}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    // 2. Skip if plan already exists
    const { data: existing } = await supabase
      .from("remediation_plans")
      .select("id")
      .eq("reg_update_id", reg_update_id)
      .maybeSingle();
    if (existing) {
      return new Response(JSON.stringify({ plan_id: existing.id, skipped: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 3. Direct KB matches via kb_source_links
    const { data: directLinks } = await supabase
      .from("kb_source_links")
      .select("kb_doc_id")
      .eq("source_id", regUpdate.source_id)
      .eq("organization_id", organization_id);
    const directIds = new Set((directLinks ?? []).map((r: any) => r.kb_doc_id as string));

    // 4. Semantic KB matches via embeddings
    let semanticIds = new Set<string>();
    try {
      const queryEmbedding = await embed(regSummary || "regulatory update", apiKey);
      const { data: matches } = await supabase.rpc("match_kb_docs", {
        query_embedding: queryEmbedding,
        org_id: organization_id,
        match_count: 15,
        min_similarity: 0.55,
      });
      semanticIds = new Set((matches ?? []).map((m: any) => m.kb_doc_id as string));
    } catch (e) {
      console.warn("[analyze-reg-impact] semantic match skipped:", e);
    }

    const allKbIds = Array.from(new Set([...directIds, ...semanticIds]));

    // 5. Load KB doc snippets for LLM context
    const { data: kbDocs } = allKbIds.length
      ? await supabase
          .from("knowledge_base_docs")
          .select("id, title, content_text")
          .in("id", allKbIds)
          .eq("organization_id", organization_id)
          .eq("is_active", true)
      : { data: [] };

    // 6. Load pending/approved review items for the org
    const { data: reviewItems } = await supabase
      .from("review_queue")
      .select("id, type, status, payload_json, territory_id, created_at")
      .eq("organization_id", organization_id)
      .in("status", ["new", "in_review", "changes_requested", "approved"])
      .order("created_at", { ascending: false })
      .limit(40);

    const candidates: Candidate[] = [];
    for (const d of kbDocs ?? []) {
      candidates.push({
        entity_type: "kb_doc",
        entity_id: d.id,
        title: d.title,
        snippet: String(d.content_text ?? "").slice(0, 500),
        base_similarity: directIds.has(d.id) ? 1 : 0.7,
      });
    }
    for (const r of reviewItems ?? []) {
      const p = (r.payload_json ?? {}) as Record<string, unknown>;
      const title =
        (p.headline as string) ||
        ((p.summary as Record<string, unknown>)?.title as string) ||
        (p.title as string) ||
        `${r.type} item`;
      const body =
        (p.body as string) ||
        (p.copy as string) ||
        JSON.stringify(p).slice(0, 400);
      candidates.push({
        entity_type: "review_item",
        entity_id: r.id,
        title: String(title).slice(0, 120),
        snippet: String(body).slice(0, 400),
      });
    }

    // 7. If no candidates, still create a plan so compliance sees the change
    if (candidates.length === 0) {
      const { data: plan, error: planErr } = await supabase
        .from("remediation_plans")
        .insert({
          organization_id,
          reg_update_id,
          title: String(sj.title ?? "Regulatory change").slice(0, 200),
          summary: "No affected items detected automatically. Manual review recommended.",
          severity: "low",
          status: "open",
        })
        .select("id")
        .single();
      if (planErr) throw planErr;
      return new Response(
        JSON.stringify({ plan_id: plan.id, items_count: 0 }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // 8. Ask LLM to rank + draft revisions
    const ranked = await llmRank(regSummary, candidates, apiKey);

    // 9. Create plan
    const { data: plan, error: planErr } = await supabase
      .from("remediation_plans")
      .insert({
        organization_id,
        reg_update_id,
        title: ranked.plan.title.slice(0, 200),
        summary: ranked.plan.summary,
        severity: ["low", "medium", "high", "critical"].includes(ranked.plan.severity)
          ? ranked.plan.severity
          : "medium",
        status: "open",
      })
      .select("id")
      .single();
    if (planErr) throw planErr;

    // 10. Insert items (dedupe on entity_id, cap at 25)
    const seen = new Set<string>();
    const items = ranked.items
      .filter((i) => {
        if (!i.entity_id || seen.has(i.entity_id)) return false;
        seen.add(i.entity_id);
        return i.ai_confidence >= 0.4;
      })
      .slice(0, 25)
      .map((i) => ({
        plan_id: plan.id,
        organization_id,
        entity_type: i.entity_type,
        entity_id: i.entity_id,
        impact_reason: i.impact_reason,
        suggested_action: i.suggested_action,
        proposed_revision: i.proposed_revision ?? null,
        ai_confidence: Math.min(1, Math.max(0, i.ai_confidence)),
        status: "pending",
      }));

    if (items.length) {
      const { error: itemsErr } = await supabase.from("remediation_items").insert(items);
      if (itemsErr) throw itemsErr;
    }

    return new Response(
      JSON.stringify({ plan_id: plan.id, items_count: items.length }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    console.error("[analyze-reg-impact] error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : String(e) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
