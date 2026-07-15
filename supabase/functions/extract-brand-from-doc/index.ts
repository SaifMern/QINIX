import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { extractText, getDocumentProxy } from "https://esm.sh/unpdf@0.12.1";
import mammoth from "https://esm.sh/mammoth@1.8.0?target=deno";
import { getCorsHeaders } from "../_shared/cors.ts";

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

interface Body {
  storage_path: string;
  organization_id: string;
  file_name?: string;
}

function extFromName(name: string): string {
  const m = name.toLowerCase().match(/\.([a-z0-9]+)$/);
  return m ? m[1] : "";
}

async function downloadBytes(path: string): Promise<Uint8Array> {
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
  const { data, error } = await admin.storage.from("brand-assets").download(path);
  if (error || !data) throw new Error(error?.message || "Download failed");
  return new Uint8Array(await data.arrayBuffer());
}

async function extractDocumentText(bytes: Uint8Array, fileName: string): Promise<string> {
  const ext = extFromName(fileName);
  try {
    if (ext === "pdf") {
      const pdf = await getDocumentProxy(bytes);
      const { text } = await extractText(pdf, { mergePages: true });
      return Array.isArray(text) ? text.join("\n") : text;
    }
    if (ext === "docx") {
      const { value } = await mammoth.extractRawText({ arrayBuffer: bytes.buffer });
      return value || "";
    }
  } catch (e) {
    console.error("[extract-brand-from-doc] binary parse failed, falling back to utf8", e);
  }
  // txt / md / fallback: decode as UTF-8
  return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
}

Deno.serve(async (req) => {
  const cors = getCorsHeaders(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  try {
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");
    const authHeader = req.headers.get("Authorization") || "";
    const jwt = authHeader.replace("Bearer ", "");
    if (!jwt) throw new Error("Missing auth");

    const userClient = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: `Bearer ${jwt}` } },
    });
    const { data: userData } = await userClient.auth.getUser();
    const user = userData.user;
    if (!user) throw new Error("Not authenticated");

    const { storage_path, organization_id, file_name }: Body = await req.json();
    if (!storage_path || !organization_id) throw new Error("storage_path & organization_id required");

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);

    const { data: membership } = await admin
      .from("organization_memberships")
      .select("role")
      .eq("user_id", user.id)
      .eq("organization_id", organization_id)
      .maybeSingle();
    if (!membership || !["owner", "admin", "marketer"].includes(membership.role)) {
      const { data: isSuper } = await admin.rpc("is_super_admin", { _user_id: user.id });
      if (!isSuper) throw new Error("Insufficient permissions");
    }

    await admin.from("brand_assets").insert({
      organization_id,
      kind: "brand_book",
      label: file_name || "Brand book",
      storage_path,
      created_by: user.id,
    });

    const bytes = await downloadBytes(storage_path);
    const rawText = await extractDocumentText(bytes, file_name || storage_path);
    const text = rawText
      .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\uFFFF]/g, " ")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
      .slice(0, 16000);
    if (!text || text.length < 30) {
      throw new Error("Could not extract readable text from this document. Try a .txt, .md, .pdf or .docx file.");
    }

    const llmRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content:
              "You extract a brand profile from a brand book / guidelines document. Respond ONLY with valid JSON. Leave fields empty when unknown.",
          },
          {
            role: "user",
            content: `Document name: ${file_name || ""}\nDocument text (truncated):\n${text}\n\nReturn JSON:\n{\n  "brand_name": string,\n  "tagline": string,\n  "positioning": string,\n  "mission": string,\n  "audience": string,\n  "voice": { "adjectives": string[], "do": string[], "dont": string[], "examples": string[] },\n  "visual": { "colors": { "primary": string, "secondary": string, "accent": string }, "fonts": { "heading": string, "body": string } },\n  "rules": { "forbidden_words": string[], "required_disclaimers": string[], "preferred_ctas": string[] }\n}`,
          },
        ],
        temperature: 0.3,
        max_tokens: 1800,
      }),
    });
    if (!llmRes.ok) {
      const t = await llmRes.text();
      throw new Error(`AI Gateway error ${llmRes.status}: ${t.slice(0, 200)}`);
    }
    const llm = await llmRes.json();
    let extracted: any = {};
    try {
      const raw = llm.choices?.[0]?.message?.content || "{}";
      extracted = JSON.parse(raw.replace(/```json\s*|\s*```/g, "").trim());
    } catch (e) {
      console.error("LLM parse failed", e);
    }

    const { data: existing } = await admin
      .from("brand_profiles")
      .select("*")
      .eq("organization_id", organization_id)
      .maybeSingle();

    // Prefer newly extracted values when present; fall back to existing.
    const pick = (a: any, b: any) => (a !== undefined && a !== null && a !== "" ? a : b ?? null);

    const exVisual = existing?.visual || {};
    const newVisual = extracted.visual || {};
    const mergedVisual = {
      ...exVisual,
      ...newVisual,
      colors: { ...(exVisual.colors || {}), ...(newVisual.colors || {}) },
      fonts: { ...(exVisual.fonts || {}), ...(newVisual.fonts || {}) },
    };

    const payload: any = {
      organization_id,
      brand_name: pick(extracted.brand_name, existing?.brand_name),
      tagline: pick(extracted.tagline, existing?.tagline),
      positioning: pick(extracted.positioning, existing?.positioning),
      mission: pick(extracted.mission, existing?.mission),
      audience: pick(extracted.audience, existing?.audience),
      voice: { ...(existing?.voice || {}), ...(extracted.voice || {}) },
      visual: mergedVisual,
      rules: { ...(existing?.rules || {}), ...(extracted.rules || {}) },
      source: existing?.source || "upload",
      last_synced_at: new Date().toISOString(),
      created_by: user.id,
    };

    let saved: any;
    if (existing?.id) {
      const { data, error } = await admin
        .from("brand_profiles")
        .update(payload)
        .eq("id", existing.id)
        .select("*")
        .single();
      if (error) throw error;
      saved = data;
    } else {
      const { data, error } = await admin
        .from("brand_profiles")
        .insert(payload)
        .select("*")
        .single();
      if (error) throw error;
      saved = data;
    }

    return new Response(JSON.stringify({ brand_profile: saved }), {
      headers: { ...cors, "Content-Type": "application/json" },
    });
  } catch (e: any) {
    console.error("[extract-brand-from-doc]", e);
    return new Response(JSON.stringify({ error: e.message || String(e) }), {
      status: 400,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }
});
