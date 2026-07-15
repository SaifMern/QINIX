import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getCorsHeaders } from "../_shared/cors.ts";

// Ad-hoc IP rate limit: max N questions per hashed identifier per rolling window.
// We track TWO keys (IP and a client cookie+UA fingerprint) and block if EITHER
// crosses the threshold. This catches both basic abuse and IPv6/CGNAT rotation.
const IP_LIMIT_MAX = 8;
const CLIENT_LIMIT_MAX = 5; // tighter than IP — same browser shouldn't need more
const IP_LIMIT_WINDOW_HOURS = 24;

function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("cf-connecting-ip")
    || req.headers.get("x-real-ip")
    || "unknown";
}

// Fallback fingerprint: client-supplied stable cookie ID + User-Agent + Accept-Language.
// Hashed with the service-role key as salt so we never store anything reversible.
function getClientFingerprint(req: Request): string | null {
  const clientId = req.headers.get("x-demo-client-id");
  if (!clientId || clientId.length < 8 || clientId.length > 128) return null;
  const ua = (req.headers.get("user-agent") || "").slice(0, 200);
  const lang = (req.headers.get("accept-language") || "").slice(0, 60);
  return `${clientId}|${ua}|${lang}`;
}

async function sha256(input: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${input}`);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const lovableKey = Deno.env.get("LOVABLE_API_KEY");
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const admin = createClient(supabaseUrl, serviceKey);
    const ip = getClientIp(req);
    const ipHash = await sha256(ip, serviceKey);
    const fp = getClientFingerprint(req);
    const clientHash = fp ? await sha256(fp, serviceKey) : null;

    const body = await req.json().catch(() => ({}));
    const action = (body?.action as string) || "ask";

    // -------- Analytics tracking endpoint --------
    if (action === "track") {
      const eventType = String(body?.event_type || "").slice(0, 60);
      const allowed = new Set([
        "limit_reached_client",
        "signup_clicked",
        "suggestion_clicked",
        "demo_viewed",
      ]);
      if (!allowed.has(eventType)) {
        return new Response(JSON.stringify({ error: "Invalid event_type" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const metadata = (body?.metadata && typeof body.metadata === "object")
        ? body.metadata
        : {};
      // Best-effort, never block the client
      admin.from("demo_chat_events").insert({
        event_type: eventType,
        ip_hash: ipHash,
        metadata,
      }).then(({ error }) => {
        if (error) console.error("track insert error", error);
      });
      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // -------- Ask endpoint --------
    if (!lovableKey) {
      return new Response(JSON.stringify({ error: "AI not configured" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { question, history } = body ?? {};
    if (!question || typeof question !== "string" || question.trim().length === 0 || question.length > 1000) {
      return new Response(JSON.stringify({ error: "Please enter a question (max 1000 characters)." }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ---- Rate limit check (IP + client fingerprint, whichever trips first) ----
    const sinceIso = new Date(Date.now() - IP_LIMIT_WINDOW_HOURS * 60 * 60 * 1000).toISOString();
    const [ipCountRes, clientCountRes] = await Promise.all([
      admin
        .from("demo_chat_rate_limit")
        .select("id", { count: "exact", head: true })
        .eq("ip_hash", ipHash)
        .gte("created_at", sinceIso),
      clientHash
        ? admin
            .from("demo_chat_rate_limit")
            .select("id", { count: "exact", head: true })
            .eq("client_hash", clientHash)
            .gte("created_at", sinceIso)
        : Promise.resolve({ count: 0, error: null } as any),
    ]);

    if (ipCountRes.error) console.error("ip rate limit count error", ipCountRes.error);
    if ((clientCountRes as any).error) console.error("client rate limit count error", (clientCountRes as any).error);

    const ipCount = ipCountRes.count ?? 0;
    const clientCount = (clientCountRes as any).count ?? 0;
    const ipTripped = ipCount >= IP_LIMIT_MAX;
    const clientTripped = clientHash !== null && clientCount >= CLIENT_LIMIT_MAX;

    if (ipTripped || clientTripped) {
      // Log analytics (best-effort) and return 429
      admin.from("demo_chat_events").insert({
        event_type: "limit_reached_ip",
        ip_hash: ipHash,
        metadata: {
          ip_count: ipCount,
          client_count: clientCount,
          tripped_by: ipTripped && clientTripped ? "both" : ipTripped ? "ip" : "client",
          window_hours: IP_LIMIT_WINDOW_HOURS,
        },
      }).then(({ error }) => { if (error) console.error("event insert error", error); });

      return new Response(
        JSON.stringify({
          error: "You've reached the demo limit for today. Sign up free to continue with unlimited questions grounded in your live sources.",
          code: "demo_ip_limit",
        }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const systemPrompt = `You are a regulatory research assistant for an iGaming compliance team, running in PUBLIC DEMO mode on the QINIX marketing site.

This is a no-account demo so visitors can experience the product. You DO NOT have access to a customer's monitored sources, internal knowledge base, or active territories.

CRITICAL RULES:
- NEVER claim something is "compliant", "approved", or "legal" in absolute terms. Use phrases like "appears to align with", "based on publicly available regulator guidance", "we recommend confirming with legal counsel".
- Answer based on widely-known regulator publications (UKGC, MGA, Spelinspektionen, Spillemyndigheden, DGOJ, AGCO, ARJEL/ANJ, ADM, SRIJ, KSA, etc.).
- When you reference a regulator, name it in the body (e.g. "UKGC LCCP 5.1.2") rather than bracketed citation IDs — there is no live source list in demo mode.
- If you don't know, say so plainly and recommend the relevant regulator's website.
- End every answer with this single italicised line: *Demo mode — sign up to ground answers in your live sources, internal policies, and active territories.*
- Format your response in markdown (headings, bullets) and keep it under ~250 words.`;

    const messages = [
      { role: "system", content: systemPrompt },
      ...(Array.isArray(history)
        ? history.slice(-6).map((m: any) => ({
            role: m.role === "assistant" ? "assistant" : "user",
            content: String(m.content || "").slice(0, 2000),
          }))
        : []),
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
        return new Response(JSON.stringify({ error: "Demo is busy — please try again in a moment." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await aiRes.text().catch(() => "");
      console.error("public chat AI gateway error", aiRes.status, t);
      return new Response(JSON.stringify({ error: "Demo temporarily unavailable. Please try again." }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const completion = await aiRes.json();
    const answer = String(completion?.choices?.[0]?.message?.content || "").trim();

    // Record the question for rate-limit + analytics (best-effort, in parallel)
    admin.from("demo_chat_rate_limit").insert({ ip_hash: ipHash, client_hash: clientHash })
      .then(({ error }) => { if (error) console.error("rate limit insert error", error); });
    admin.from("demo_chat_events").insert({
      event_type: "question_asked",
      ip_hash: ipHash,
      metadata: {
        question_length: question.length,
        answer_length: answer.length,
        history_turns: Array.isArray(history) ? history.length : 0,
      },
    }).then(({ error }) => { if (error) console.error("event insert error", error); });

    return new Response(JSON.stringify({ answer }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("regulatory-chat-public error", e);
    return new Response(JSON.stringify({ error: "An error occurred. Please try again." }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
