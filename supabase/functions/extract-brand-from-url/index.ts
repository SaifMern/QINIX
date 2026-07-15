import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { getCorsHeaders } from "../_shared/cors.ts";
import { assertSafeHttpUrl } from "../_shared/safe-url.ts";

const FIRECRAWL_API_KEY = Deno.env.get("FIRECRAWL_API_KEY");
const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

interface Body {
  url: string;
  organization_id: string;
}

Deno.serve(async (req) => {
  const cors = getCorsHeaders(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  try {
    if (!FIRECRAWL_API_KEY) throw new Error("FIRECRAWL_API_KEY not configured");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    // Auth: identify caller from JWT
    const authHeader = req.headers.get("Authorization") || "";
    const jwt = authHeader.replace("Bearer ", "");
    if (!jwt) throw new Error("Missing auth");

    const userClient = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: `Bearer ${jwt}` } },
    });
    const { data: userData } = await userClient.auth.getUser();
    const user = userData.user;
    if (!user) throw new Error("Not authenticated");

    const { url, organization_id }: Body = await req.json();
    if (!url || !organization_id) throw new Error("url and organization_id required");
    try {
      assertSafeHttpUrl(url);
    } catch (e: any) {
      return new Response(
        JSON.stringify({ error: "INVALID_URL", message: e?.message || "Invalid URL" }),
        { status: 400, headers: { ...cors, "Content-Type": "application/json" } },
      );
    }

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);

    // Verify user is org member with write rights
    const { data: membership } = await admin
      .from("organization_memberships")
      .select("role")
      .eq("user_id", user.id)
      .eq("organization_id", organization_id)
      .maybeSingle();
    if (!membership || !["owner", "admin", "marketer"].includes(membership.role)) {
      // also accept super admin
      const { data: isSuper } = await admin.rpc("is_super_admin", { _user_id: user.id });
      if (!isSuper) throw new Error("Insufficient permissions");
    }

    // 1) Try our own lightweight crawler first; fall back to Firecrawl if it fails
    let branding: any = {};
    let markdown = "";
    let summary = "";
    let meta: any = {};
    let scrapeSource: "native" | "firecrawl" = "native";

    const native = await nativeScrape(url).catch((e) => {
      console.warn("[native scrape failed]", e?.message || e);
      return null;
    });

    if (native && (native.markdown?.length || 0) > 200) {
      branding = native.branding;
      markdown = native.markdown.slice(0, 8000);
      meta = native.metadata;
      summary = native.summary;
    } else {
      scrapeSource = "firecrawl";
      if (!FIRECRAWL_API_KEY) {
        return new Response(
          JSON.stringify({
            error: "SCRAPE_FAILED",
            fallback: true,
            message: "Could not fetch the URL. Please try a different URL or use manual entry.",
          }),
          { status: 200, headers: { ...cors, "Content-Type": "application/json" } },
        );
      }
      const fcRes = await fetch("https://api.firecrawl.dev/v2/scrape", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${FIRECRAWL_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url,
          formats: ["branding", "markdown", "summary"],
          onlyMainContent: true,
        }),
      });
      if (!fcRes.ok) {
        const t = await fcRes.text();
        console.error(`Firecrawl error ${fcRes.status}: ${t.slice(0, 300)}`);
        if (fcRes.status === 402) {
          return new Response(
            JSON.stringify({
              error: "INSUFFICIENT_CREDITS",
              fallback: true,
              message:
                "The website scraping service is out of credits. Please switch to manual entry or upload a brand document instead.",
            }),
            { status: 200, headers: { ...cors, "Content-Type": "application/json" } },
          );
        }
        return new Response(
          JSON.stringify({
            error: fcRes.status >= 500 ? "SERVICE_UNAVAILABLE" : `SCRAPE_FAILED_${fcRes.status}`,
            fallback: true,
            message: "Could not scrape the provided URL. Please try a different URL or use manual entry.",
          }),
          { status: 200, headers: { ...cors, "Content-Type": "application/json" } },
        );
      }
      const fc = await fcRes.json();
      const root = fc.data ?? fc;
      branding = root.branding || {};
      markdown = (root.markdown || "").slice(0, 8000);
      summary = root.summary || "";
      meta = root.metadata || {};
    }


    // 2) LLM extract verbal identity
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
              "You analyze a company website and extract its brand verbal identity. Respond ONLY with valid JSON matching the requested schema. Be concise and factual.",
          },
          {
            role: "user",
            content: `Website URL: ${url}
Title: ${meta.title || ""}
Description: ${meta.description || ""}
Summary: ${summary}

PAGE CONTENT (markdown, truncated):
${markdown}

Return JSON with this exact shape:
{
  "brand_name": string,
  "tagline": string,
  "positioning": string,
  "mission": string,
  "audience": string,
  "voice": {
    "adjectives": string[],
    "do": string[],
    "dont": string[],
    "examples": string[]
  },
  "imagery_style": string
}
- adjectives: 3-5 tone words.
- examples: 3 short representative phrases pulled or paraphrased from the page.
- do / dont: 3-5 short guidance bullets each.`,
          },
        ],
        temperature: 0.4,
        max_tokens: 1500,
      }),
    });
    if (!llmRes.ok) {
      const t = await llmRes.text();
      throw new Error(`AI Gateway error ${llmRes.status}: ${t.slice(0, 200)}`);
    }
    const llm = await llmRes.json();
    let verbal: any = {};
    try {
      const raw = llm.choices?.[0]?.message?.content || "{}";
      const cleaned = raw.replace(/```json\s*|\s*```/g, "").trim();
      verbal = JSON.parse(cleaned);
    } catch (e) {
      console.error("LLM JSON parse failed", e);
    }

    // 3) Build visual from Firecrawl branding payload
    const colors = branding.colors || {};
    const visual = {
      logo_light: branding.logo || branding.images?.logo || null,
      favicon: branding.images?.favicon || null,
      colors: {
        primary: colors.primary || null,
        secondary: colors.secondary || null,
        accent: colors.accent || null,
        background: colors.background || null,
        foreground: colors.textPrimary || null,
      },
      fonts: {
        heading: branding.typography?.fontFamilies?.heading || branding.fonts?.[0]?.family || null,
        body: branding.typography?.fontFamilies?.primary || branding.fonts?.[1]?.family || null,
      },
      imagery_style: verbal.imagery_style || null,
    };

    // 4) Upsert brand_profiles
    const { data: existing } = await admin
      .from("brand_profiles")
      .select("id")
      .eq("organization_id", organization_id)
      .maybeSingle();

    const payload: any = {
      organization_id,
      brand_name: verbal.brand_name || meta.title || null,
      tagline: verbal.tagline || null,
      positioning: verbal.positioning || null,
      mission: verbal.mission || null,
      audience: verbal.audience || null,
      voice: {
        adjectives: verbal.voice?.adjectives || [],
        do: verbal.voice?.do || [],
        dont: verbal.voice?.dont || [],
        examples: verbal.voice?.examples || [],
      },
      visual,
      source: "scrape",
      source_url: url,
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

    return new Response(JSON.stringify({ brand_profile: saved, scrape_source: scrapeSource }), {
      headers: { ...cors, "Content-Type": "application/json" },
    });

  } catch (e: any) {
    console.error("[extract-brand-from-url]", e);
    return new Response(
      JSON.stringify({
        error: "EXTRACTION_FAILED",
        message: "Brand extraction failed. Please try again or use manual entry.",
      }),
      { status: 400, headers: { ...cors, "Content-Type": "application/json" } },
    );
  }
});

// ---------- Native lightweight scraper ----------
async function nativeScrape(url: string): Promise<{
  markdown: string;
  summary: string;
  metadata: { title: string; description: string; sourceURL: string };
  branding: any;
} | null> {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), 15000);
  let res: Response;
  try {
    res = await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });
  } finally {
    clearTimeout(t);
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const ct = res.headers.get("content-type") || "";
  if (!ct.includes("html")) throw new Error(`Non-HTML content-type: ${ct}`);
  const html = await res.text();

  const base = new URL(url);
  const abs = (u?: string | null) => {
    if (!u) return null;
    try { return new URL(u, base).toString(); } catch { return null; }
  };

  const pick = (re: RegExp) => html.match(re)?.[1]?.trim() || "";
  const title =
    pick(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) ||
    pick(/<title[^>]*>([^<]+)<\/title>/i);
  const description =
    pick(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) ||
    pick(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i);

  const themeColor = pick(/<meta[^>]+name=["']theme-color["'][^>]+content=["']([^"']+)["']/i);
  const ogImage = abs(pick(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i));
  const favicon =
    abs(pick(/<link[^>]+rel=["'][^"']*icon[^"']*["'][^>]+href=["']([^"']+)["']/i)) ||
    abs("/favicon.ico");

  // Logo: look for <img> with logo-like attrs
  const logoMatch = html.match(
    /<img[^>]+(?:alt|class|id|src)=["'][^"']*logo[^"']*["'][^>]*>/i,
  );
  let logo: string | null = null;
  if (logoMatch) {
    const src = logoMatch[0].match(/\ssrc=["']([^"']+)["']/i)?.[1];
    logo = abs(src);
  }

  // Fonts: scan inline styles + <link href="fonts.googleapis...">
  const fonts = new Set<string>();
  for (const m of html.matchAll(/font-family\s*:\s*([^;"'}]+)/gi)) {
    const first = m[1].split(",")[0].replace(/["']/g, "").trim();
    if (first && first.length < 40) fonts.add(first);
  }
  for (const m of html.matchAll(/fonts\.googleapis\.com\/css2?\?[^"']*family=([^&"':]+)/gi)) {
    fonts.add(decodeURIComponent(m[1]).replace(/\+/g, " "));
  }

  // Colors — prefer semantic signals over raw frequency
  // 1) theme-color meta, 2) msapplication-TileColor, 3) CSS custom properties
  //    (--primary, --brand, --color-primary, --accent, etc.) from inline <style> and the
  //    first linked stylesheet, 4) frequency-based with grey/white/black filtered out.
  const tileColor = pick(/<meta[^>]+name=["']msapplication-TileColor["'][^>]+content=["']([^"']+)["']/i);

  const normHex = (raw: string): string | null => {
    const v = raw.trim().toLowerCase();
    let m = v.match(/^#([0-9a-f]{6})$/);
    if (m) return "#" + m[1];
    m = v.match(/^#([0-9a-f]{3})$/);
    if (m) return "#" + m[1].split("").map((c) => c + c).join("");
    m = v.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (m) {
      const toHex = (n: string) => Math.max(0, Math.min(255, parseInt(n, 10))).toString(16).padStart(2, "0");
      return "#" + toHex(m[1]) + toHex(m[2]) + toHex(m[3]);
    }
    return null;
  };

  const isDullColor = (hex: string): boolean => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const lightness = (max + min) / 2;
    const saturation = max === min ? 0 : (max - min) / (255 - Math.abs(max + min - 255));
    // Near-white, near-black, or low-saturation greys
    if (lightness > 240 || lightness < 15) return true;
    if (saturation < 0.18) return true;
    return false;
  };

  // Pull CSS custom properties (most reliable brand-color signal)
  const cssVarColors: { name: string; hex: string }[] = [];
  const collectVars = (source: string) => {
    for (const m of source.matchAll(/--([a-z0-9-]*(?:primary|brand|accent|secondary|main|theme|color)[a-z0-9-]*)\s*:\s*([^;}\n]+)/gi)) {
      const hex = normHex(m[2]);
      if (hex && !isDullColor(hex)) cssVarColors.push({ name: m[1].toLowerCase(), hex });
    }
  };
  // Inline <style> blocks
  for (const sm of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) collectVars(sm[1]);

  // First linked stylesheet (best effort, capped)
  try {
    const cssHref = abs(pick(/<link[^>]+rel=["']stylesheet["'][^>]+href=["']([^"']+)["']/i));
    if (cssHref) {
      const cssCtl = new AbortController();
      const cssTimer = setTimeout(() => cssCtl.abort(), 4000);
      const cssRes = await fetch(cssHref, { signal: cssCtl.signal, redirect: "follow" }).catch(() => null);
      clearTimeout(cssTimer);
      if (cssRes && cssRes.ok) {
        const cssText = (await cssRes.text()).slice(0, 200_000);
        collectVars(cssText);
      }
    }
  } catch { /* ignore */ }

  const pickVar = (kw: RegExp) => cssVarColors.find((c) => kw.test(c.name))?.hex || null;
  const varPrimary = pickVar(/(^|-)(primary|brand|main|theme)(-|$)/);
  const varSecondary = cssVarColors.find((c) => /(^|-)secondary(-|$)/.test(c.name) && c.hex !== varPrimary)?.hex || null;
  const varAccent = cssVarColors.find((c) => /(^|-)accent(-|$)/.test(c.name) && c.hex !== varPrimary && c.hex !== varSecondary)?.hex || null;

  // Frequency fallback, filtered
  const colorCounts = new Map<string, number>();
  for (const m of html.matchAll(/#([0-9a-f]{6})\b/gi)) {
    const c = "#" + m[1].toLowerCase();
    if (isDullColor(c)) continue;
    colorCounts.set(c, (colorCounts.get(c) || 0) + 1);
  }
  const freqColors = [...colorCounts.entries()]
    .filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1])
    .map(([c]) => c);

  const normalize = (c?: string | null) => (c ? normHex(c) : null);
  const primary = normalize(themeColor) || normalize(tileColor) || varPrimary || freqColors[0] || null;
  const secondary = varSecondary || freqColors.find((c) => c !== primary) || null;
  const accent = varAccent || freqColors.find((c) => c !== primary && c !== secondary) || null;
  const sortedColors = [primary, secondary, accent].filter(Boolean) as string[];

  // Strip to markdown-ish text
  const cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ");
  const text = cleaned
    .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, "\n# $1\n")
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, "\n## $1\n")
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, "\n### $1\n")
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, "\n- $1")
    .replace(/<\/(p|div|section|article|br)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  const markdown = `# ${title}\n\n${description}\n\n${text}`.slice(0, 12000);
  const summary = description || text.slice(0, 400);

  const fontList = [...fonts].slice(0, 4).map((family) => ({ family }));

  return {
    markdown,
    summary,
    metadata: { title, description, sourceURL: url },
    branding: {
      logo,
      colors: {
        primary,
        secondary,
        accent,
        background: null,
        textPrimary: null,
      },
      fonts: fontList,
      typography: {
        fontFamilies: {
          primary: fontList[0]?.family || null,
          heading: fontList[0]?.family || null,
        },
      },
      images: { logo, favicon, ogImage },
    },
  };
}

