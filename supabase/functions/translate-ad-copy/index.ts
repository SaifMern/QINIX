import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getCorsHeaders } from "../_shared/cors.ts";

serve(async (req) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Authenticate
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    let userId: string | null = null;
    if (claimsError || !claimsData?.claims) {
      const { data: u, error: authError } = await supabase.auth.getUser();
      if (authError || !u?.user) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      userId = u.user.id;
    } else {
      userId = claimsData.claims.sub as string;
    }

    // Subscription gate - require active paid plan in any of the user's orgs
    const { data: memberships } = await supabase
      .from("organization_memberships")
      .select("organization_id")
      .eq("user_id", userId);
    const { checkOrgSubscription, subscriptionRequiredResponse } = await import("../_shared/subscription.ts");
    let anyActive = false;
    for (const m of memberships ?? []) {
      const r = await checkOrgSubscription(m.organization_id);
      if (r.active) { anyActive = true; break; }
    }
    if (!anyActive) {
      return subscriptionRequiredResponse({ active: false, reason: "An active paid subscription is required." }, corsHeaders);
    }

    const { textFields, sourceLanguage } = await req.json();

    if (!textFields || typeof textFields !== "object" || Object.keys(textFields).length === 0) {
      return new Response(JSON.stringify({ error: "textFields object is required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Size guards to prevent AI credit abuse
    const MAX_FIELDS = 30;
    const MAX_FIELD_CHARS = 2000;
    const MAX_TOTAL_CHARS = 15000;

    const keys = Object.keys(textFields);
    if (keys.length > MAX_FIELDS) {
      return new Response(JSON.stringify({ error: `Too many fields (max ${MAX_FIELDS})` }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    let totalChars = 0;
    for (const [key, value] of Object.entries(textFields)) {
      const flat = Array.isArray(value) ? value.join(" ") : (typeof value === "string" ? value : JSON.stringify(value));
      if (typeof flat !== "string" || flat.length > MAX_FIELD_CHARS) {
        return new Response(JSON.stringify({ error: `Field '${key}' exceeds size limit` }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      totalChars += flat.length;
    }
    if (totalChars > MAX_TOTAL_CHARS) {
      return new Response(JSON.stringify({ error: "Payload exceeds size limit" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Build a structured prompt for translation
    const fieldsJson = JSON.stringify(textFields, null, 2);
    const langHint = sourceLanguage ? `The source language is ${sourceLanguage}.` : "Auto-detect the source language.";

    const systemPrompt = `You are a professional translator specializing in marketing and advertising content.
Translate ALL text values in the provided JSON object into English.
${langHint}
Preserve the exact JSON structure and keys. Only translate the string values.
For arrays, translate each element. Keep the translation natural, accurate, and faithful to the marketing tone.
Return ONLY valid JSON — no markdown, no explanation.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: fieldsJson },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errText = await response.text();
      console.error("AI gateway error:", response.status, errText);
      throw new Error("Translation service unavailable");
    }

    const aiResponse = await response.json();
    const content = aiResponse.choices?.[0]?.message?.content || "";

    // Parse the JSON response, stripping markdown fences if present
    let cleaned = content.trim();
    if (cleaned.startsWith("```")) {
      cleaned = cleaned.replace(/^```(?:json)?\s*/, "").replace(/```\s*$/, "").trim();
    }

    const translated = JSON.parse(cleaned);

    return new Response(JSON.stringify({ translation: translated }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Translation error:", error);
    return new Response(JSON.stringify({ error: "Translation failed. Please try again." }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
