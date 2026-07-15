import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { crypto } from "https://deno.land/std@0.168.0/crypto/mod.ts";
import { z } from "https://deno.land/x/zod@v3.23.8/mod.ts";
import { isSafeHttpUrl } from "../_shared/safe-url.ts";

// CORS configuration with origin validation
const ALLOWED_ORIGINS = [
  'https://id-preview--854a92eb-f024-43e8-a3b9-c7ca520d0dc9.lovable.app',
  'https://qinix.com',
  'https://www.qinix.com',
];

function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return false;
  if (ALLOWED_ORIGINS.includes(origin)) return true;
  if (origin.match(/^https:\/\/[a-z0-9-]+--[a-f0-9-]+\.lovable\.app$/)) return true;
  if (origin.match(/^https:\/\/[a-f0-9-]+\.lovableproject\.com$/)) return true;
  if (origin.match(/^https:\/\/[a-z0-9-]+(?:-[a-z0-9-]+)*\.vercel\.app$/)) return true;
  if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) return true;
  return false;
}

function getCorsHeaders(origin: string | null): Record<string, string> {
  const allowedOrigin = isAllowedOrigin(origin) ? origin! : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version, x-cron-secret',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Credentials': 'true',
  };
}

import { timingSafeEqual } from "../_shared/timing-safe.ts";

// UUID validation regex pattern
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Input validation schema for optional body parameters
const regulatoryMonitorSchema = z.object({
  sourceId: z.string()
    .regex(uuidPattern, "sourceId must be a valid UUID")
    .optional()
    .nullable(),
  organizationId: z.string()
    .regex(uuidPattern, "organizationId must be a valid UUID")
    .optional()
    .nullable(),
}).optional().nullable();

// Helper function to validate authentication for manual invocations
// Returns null if this is a valid cron/scheduler call, user info for manual calls, or error Response
async function validateRequest(req: Request, corsHeaders: Record<string, string>): Promise<{ userId: string; organizationId: string } | "cron" | Response> {
  // Check for cron secret header (for scheduled invocations) with timing-safe comparison
  const cronSecret = req.headers.get("x-cron-secret");
  const expectedCronSecret = Deno.env.get("CRON_SECRET");
  
  if (cronSecret && expectedCronSecret && timingSafeEqual(cronSecret, expectedCronSecret)) {
    console.log("[regulatory-monitor] Valid cron invocation");
    return "cron";
  }

  // For manual invocations, require authentication
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    console.error("[regulatory-monitor] Auth failed: missing authorization header");
    return new Response(
      JSON.stringify({ error: "Unauthorized - missing authorization header" }),
      { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  
  if (!supabaseUrl || !supabaseAnonKey) {
    console.error("[regulatory-monitor] Auth failed: missing SUPABASE_URL or SUPABASE_ANON_KEY env vars");
    return new Response(
      JSON.stringify({ error: "Server configuration error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } }
  });

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  
  if (authError || !user) {
    console.error("[regulatory-monitor] Auth failed: getUser error:", authError?.message || "no user");
    return new Response(
      JSON.stringify({ error: "Unauthorized - invalid token" }),
      { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  console.log(`[regulatory-monitor] Authenticated user: ${user.id}`);

  // Get user's organization and verify admin/compliance role
  // Use limit(1) instead of single() to handle users with multiple orgs
  const { data: membership, error: membershipError } = await supabase
    .from("organization_memberships")
    .select("organization_id, role")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (membershipError || !membership) {
    console.error("[regulatory-monitor] Auth failed: membership error:", membershipError?.message || "no membership found");
    return new Response(
      JSON.stringify({ error: "Forbidden - not a member of any organization" }),
      { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Only admins, owners, and compliance officers can trigger regulatory monitor
  const allowedRoles = ["admin", "owner", "compliance"];
  if (!allowedRoles.includes(membership.role)) {
    console.error(`[regulatory-monitor] Auth failed: user role '${membership.role}' not in allowed roles`);
    return new Response(
      JSON.stringify({ error: "Forbidden - insufficient permissions. Required: admin, owner, or compliance role." }),
      { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  return { userId: user.id, organizationId: membership.organization_id };
}

interface RegSource {
  id: string;
  name: string;
  url: string;
  organization_id: string;
  territory_id: string;
  fetch_type: string;
  last_checked_at: string | null;
}

interface FetchRun {
  id: string;
  checksum: string | null;
  extracted_text: string | null;
}

interface FetchResult {
  success: boolean;
  text: string;
  method: "direct" | "firecrawl";
  error?: string;
  authRequired?: boolean;
  linkCount?: number;
  wordCount?: number;
  semanticDensity?: number;
}

interface FallbackThresholds {
  min_content_length: number;
  min_link_count: number;
  min_word_count: number;
  min_semantic_density: number;
  enabled: boolean;
}

const DEFAULT_THRESHOLDS: FallbackThresholds = {
  min_content_length: 500,
  min_link_count: 3,
  min_word_count: 80,
  min_semantic_density: 0,
  enabled: true,
};

// Compute "semantic density" — share of alphabetic chars in the extracted text.
// Pages dominated by nav/menus/cookie banners tend to have lots of punctuation/short tokens.
function computeSemanticDensity(text: string): number {
  if (!text) return 0;
  const letters = (text.match(/[A-Za-zÀ-ÿ]/g) || []).length;
  return letters / text.length;
}

function countLinks(html: string): number {
  const m = html.match(/<a\s[^>]*href=/gi);
  return m ? m.length : 0;
}

function countWords(text: string): number {
  if (!text) return 0;
  return text.trim().split(/\s+/).filter(Boolean).length;
}

// Common auth-wall indicators in HTML content
const AUTH_WALL_PATTERNS = [
  /sign[\s-]?in/i,
  /log[\s-]?in/i,
  /username.*password/is,
  /authentication[\s-]required/i,
  /access[\s-]denied/i,
  /please[\s-](log|sign)[\s-]?in/i,
  /<form[^>]*action[^>]*login/i,
  /<form[^>]*action[^>]*signin/i,
  /<form[^>]*action[^>]*auth/i,
  /id=["']loginForm["']/i,
  /id=["']signInForm["']/i,
  /class=["'][^"']*login[_-]?form/i,
];

function detectAuthWall(html: string, statusCode: number): boolean {
  // Obvious auth status codes
  if (statusCode === 401 || statusCode === 403) return true;
  
  // Check for login form patterns in the HTML
  // Only flag if multiple patterns match (to avoid false positives)
  let matchCount = 0;
  for (const pattern of AUTH_WALL_PATTERNS) {
    if (pattern.test(html)) matchCount++;
    if (matchCount >= 2) return true;
  }
  return false;
}

// Minimum content length to consider a direct fetch successful (avoids cookie banners / empty shells)
const MIN_CONTENT_LENGTH = 500;

// Extract text from HTML content — improved to focus on main content
function extractTextFromHtml(html: string): string {
  // Remove non-visible / non-content blocks
  let text = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "");
  text = text.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "");
  text = text.replace(/<noscript[^>]*>[\s\S]*?<\/noscript>/gi, "");
  text = text.replace(/<svg[^>]*>[\s\S]*?<\/svg>/gi, "");
  text = text.replace(/<iframe[^>]*>[\s\S]*?<\/iframe>/gi, "");
  text = text.replace(/<!--[\s\S]*?-->/g, "");

  // Try to extract only <main>, <article>, or role="main" content first
  const mainMatch = text.match(/<main[^>]*>([\s\S]*?)<\/main>/i)
    || text.match(/<article[^>]*>([\s\S]*?)<\/article>/i)
    || text.match(/<div[^>]*role=["']main["'][^>]*>([\s\S]*?)<\/div>/i);
  if (mainMatch && mainMatch[1].length > 200) {
    text = mainMatch[1];
  }

  // Strip nav, header, footer elements to focus on body content
  text = text.replace(/<nav[^>]*>[\s\S]*?<\/nav>/gi, "");
  text = text.replace(/<header[^>]*>[\s\S]*?<\/header>/gi, "");
  text = text.replace(/<footer[^>]*>[\s\S]*?<\/footer>/gi, "");

  // Remove all remaining HTML tags
  text = text.replace(/<[^>]+>/g, " ");

  // Decode common HTML entities
  text = text.replace(/&nbsp;/g, " ");
  text = text.replace(/&amp;/g, "&");
  text = text.replace(/&lt;/g, "<");
  text = text.replace(/&gt;/g, ">");
  text = text.replace(/&quot;/g, '"');
  text = text.replace(/&#39;/g, "'");
  text = text.replace(/&apos;/g, "'");
  text = text.replace(/&#x27;/g, "'");
  text = text.replace(/&mdash;/g, "—");
  text = text.replace(/&ndash;/g, "–");
  text = text.replace(/&hellip;/g, "…");
  text = text.replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code)));

  // Normalize whitespace
  text = text.replace(/\s+/g, " ").trim();
  return text;
}

// Generate SHA-256 checksum
async function generateChecksum(text: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}

// Fetch using Firecrawl API (fallback method)
async function fetchWithFirecrawl(url: string, apiKey: string): Promise<FetchResult> {
  console.log(`[regulatory-monitor] Attempting Firecrawl fetch for: ${url}`);
  
  try {
    const response = await fetch("https://api.firecrawl.dev/v1/scrape", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url,
        formats: ["markdown"],
        onlyMainContent: true,
        waitFor: 1500, // Reduced from 3s — regulatory pages are mostly static
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error(`[regulatory-monitor] Firecrawl API error:`, response.status, errorData);
      return {
        success: false,
        text: "",
        method: "firecrawl",
        error: `Firecrawl HTTP ${response.status}: ${errorData.error || response.statusText}`,
      };
    }

    const data = await response.json();
    
    // Firecrawl v1 API nests content inside data object
    const markdown = data.data?.markdown || data.markdown || "";
    
    if (!markdown) {
      return {
        success: false,
        text: "",
        method: "firecrawl",
        error: "Firecrawl returned empty content",
      };
    }

    console.log(`[regulatory-monitor] Firecrawl success - extracted ${markdown.length} chars`);
    return {
      success: true,
      text: markdown,
      method: "firecrawl",
    };
  } catch (error) {
    console.error(`[regulatory-monitor] Firecrawl exception:`, error);
    return {
      success: false,
      text: "",
      method: "firecrawl",
      error: error instanceof Error ? error.message : "Unknown Firecrawl error",
    };
  }
}

// Cache of ETag / Last-Modified per source URL (in-memory, per invocation)
const responseCache: Record<string, { etag?: string; lastModified?: string }> = {};

// Fetch using direct HTTP request (primary method) with retry + conditional headers
async function fetchDirect(url: string, lastChecksum?: string | null): Promise<FetchResult> {
  console.log(`[regulatory-monitor] Attempting direct fetch for: ${url}`);

  if (!isSafeHttpUrl(url)) {
    return { success: false, text: "", method: "direct", error: "URL not allowed (private/internal address blocked)" };
  }

  
  const MAX_RETRIES = 2;
  let lastError = "";

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      if (attempt > 0) {
        // Exponential back-off: 1s, 2s
        await new Promise(r => setTimeout(r, attempt * 1000));
        console.log(`[regulatory-monitor] Retry ${attempt}/${MAX_RETRIES} for ${url}`);
      }

      const headers: Record<string, string> = {
        // Use a realistic browser User-Agent to avoid bot detection
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        "Accept-Encoding": "identity", // Avoid compressed responses that Deno may struggle with
        "Cache-Control": "no-cache",
      };

      // Add conditional headers if we have cached validators
      const cached = responseCache[url];
      if (cached?.etag) headers["If-None-Match"] = cached.etag;
      if (cached?.lastModified) headers["If-Modified-Since"] = cached.lastModified;

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000); // 15s timeout

      const response = await fetch(url, {
        headers,
        redirect: "follow",
        signal: controller.signal,
      });
      clearTimeout(timeout);

      // 304 Not Modified — content hasn't changed, save a Firecrawl credit
      if (response.status === 304) {
        console.log(`[regulatory-monitor] 304 Not Modified for ${url} — no change`);
        return {
          success: true,
          text: "__NOT_MODIFIED__",
          method: "direct",
        };
      }

      if (!response.ok) {
        lastError = `HTTP ${response.status}: ${response.statusText}`;
        // Detect auth-walled pages
        if (response.status === 401 || response.status === 403) {
          return { success: false, text: "", method: "direct", error: lastError, authRequired: true };
        }
        // Retry on 5xx or 429, but not on 4xx (except 429)
        if (response.status >= 500 || response.status === 429) continue;
        return { success: false, text: "", method: "direct", error: lastError };
      }

      // Cache ETag and Last-Modified for future requests
      const etag = response.headers.get("ETag");
      const lastModified = response.headers.get("Last-Modified");
      if (etag || lastModified) {
        responseCache[url] = { etag: etag || undefined, lastModified: lastModified || undefined };
      }

      const rawHtml = await response.text();
      
      // Check for auth walls in the HTML content (login forms, etc.)
      if (detectAuthWall(rawHtml, response.status)) {
        console.log(`[regulatory-monitor] Auth wall detected in HTML for ${url}`);
        return { success: false, text: "", method: "direct", error: "Authentication required - login page detected", authRequired: true };
      }
      
      const extractedText = extractTextFromHtml(rawHtml);
      const linkCount = countLinks(rawHtml);
      const wordCount = countWords(extractedText);
      const semanticDensity = computeSemanticDensity(extractedText);

      console.log(`[regulatory-monitor] Direct fetch success - ${extractedText.length} chars, ${linkCount} links, ${wordCount} words, density ${semanticDensity.toFixed(3)}`);
      return {
        success: true,
        text: extractedText,
        method: "direct",
        linkCount,
        wordCount,
        semanticDensity,
      };
    } catch (error) {
      lastError = error instanceof Error ? error.message : "Unknown fetch error";
      console.error(`[regulatory-monitor] Direct fetch attempt ${attempt} exception:`, lastError);
      // Retry on network errors
      if (attempt < MAX_RETRIES) continue;
    }
  }

  return {
    success: false,
    text: "",
    method: "direct",
    error: lastError,
  };
}

// Decide whether the direct fetch result is "good enough" given configurable thresholds.
function isResultSufficient(r: FetchResult, t: FallbackThresholds): { ok: boolean; reason?: string } {
  if (!r.success) return { ok: false, reason: r.error || 'direct fetch failed' };
  if (r.text === "__NOT_MODIFIED__") return { ok: true };
  if (r.text.length < t.min_content_length) {
    return { ok: false, reason: `content ${r.text.length} chars < min ${t.min_content_length}` };
  }
  if ((r.linkCount ?? 0) < t.min_link_count) {
    return { ok: false, reason: `links ${r.linkCount ?? 0} < min ${t.min_link_count}` };
  }
  if ((r.wordCount ?? 0) < t.min_word_count) {
    return { ok: false, reason: `words ${r.wordCount ?? 0} < min ${t.min_word_count}` };
  }
  if ((r.semanticDensity ?? 0) < t.min_semantic_density) {
    return { ok: false, reason: `density ${(r.semanticDensity ?? 0).toFixed(3)} < min ${t.min_semantic_density}` };
  }
  return { ok: true };
}

// Fetch content with Firecrawl fallback, gated by per-source-type thresholds
async function fetchWithFallback(
  url: string,
  firecrawlApiKey: string | undefined,
  thresholds: FallbackThresholds = DEFAULT_THRESHOLDS,
): Promise<FetchResult> {
  const directResult = await fetchDirect(url);

  // 304 Not Modified is a success — no need for Firecrawl
  if (directResult.success && directResult.text === "__NOT_MODIFIED__") {
    return directResult;
  }

  const verdict = isResultSufficient(directResult, thresholds);
  if (verdict.ok) return directResult;

  // Direct result was insufficient. Only fall back if rules allow it AND we have a key.
  if (thresholds.enabled && firecrawlApiKey) {
    console.log(`[regulatory-monitor] Direct fetch insufficient (${verdict.reason}), trying Firecrawl fallback...`);
    const firecrawlResult = await fetchWithFirecrawl(url, firecrawlApiKey);

    if (firecrawlResult.success) {
      return firecrawlResult;
    }

    if (!directResult.success) {
      return {
        success: false,
        text: "",
        method: "firecrawl",
        error: `Direct: ${directResult.error}; Firecrawl: ${firecrawlResult.error}`,
        authRequired: directResult.authRequired,
      };
    }
  } else if (!thresholds.enabled) {
    console.log(`[regulatory-monitor] Fallback disabled by org rules; keeping direct result (${verdict.reason})`);
  }

  return directResult;
}

// Diff types
interface DiffSegment {
  type: "unchanged" | "added" | "removed";
  text: string;
}

interface DiffResult {
  segments: DiffSegment[];
  addedCount: number;
  removedCount: number;
  unchangedCount: number;
  changePercentage: number;
}

// Simple word-based diff algorithm
function computeDiff(oldText: string | null, newText: string): DiffResult {
  if (!oldText) {
    // First fetch - everything is new
    return {
      segments: [{ type: "added", text: newText }],
      addedCount: newText.split(/\s+/).length,
      removedCount: 0,
      unchangedCount: 0,
      changePercentage: 100,
    };
  }

  const oldWords = oldText.split(/\s+/).filter(w => w.length > 0);
  const newWords = newText.split(/\s+/).filter(w => w.length > 0);

  // Build a simple LCS-based diff using a greedy approach for performance
  const segments: DiffSegment[] = [];
  let addedCount = 0;
  let removedCount = 0;
  let unchangedCount = 0;

  // Create word frequency map for quick lookup
  const newWordSet = new Set(newWords);
  const oldWordSet = new Set(oldWords);

  // Find common sequences and differences
  let oldIdx = 0;
  let newIdx = 0;
  let currentSegment: DiffSegment | null = null;

  const flushSegment = () => {
    if (currentSegment && currentSegment.text.trim()) {
      segments.push(currentSegment);
    }
    currentSegment = null;
  };

  const appendToSegment = (type: DiffSegment["type"], word: string) => {
    if (currentSegment && currentSegment.type === type) {
      currentSegment.text += " " + word;
    } else {
      flushSegment();
      currentSegment = { type, text: word };
    }
  };

  // Use a sliding window approach for better diff quality
  while (oldIdx < oldWords.length || newIdx < newWords.length) {
    if (oldIdx >= oldWords.length) {
      // Remaining new words are additions
      appendToSegment("added", newWords[newIdx]);
      addedCount++;
      newIdx++;
    } else if (newIdx >= newWords.length) {
      // Remaining old words are removals
      appendToSegment("removed", oldWords[oldIdx]);
      removedCount++;
      oldIdx++;
    } else if (oldWords[oldIdx] === newWords[newIdx]) {
      // Words match
      appendToSegment("unchanged", newWords[newIdx]);
      unchangedCount++;
      oldIdx++;
      newIdx++;
    } else {
      // Words differ - look ahead to find best match
      let foundOldInNew = -1;
      let foundNewInOld = -1;
      const lookAhead = Math.min(10, Math.max(oldWords.length - oldIdx, newWords.length - newIdx));

      for (let i = 1; i <= lookAhead; i++) {
        if (foundOldInNew === -1 && newIdx + i < newWords.length && oldWords[oldIdx] === newWords[newIdx + i]) {
          foundOldInNew = i;
        }
        if (foundNewInOld === -1 && oldIdx + i < oldWords.length && newWords[newIdx] === oldWords[oldIdx + i]) {
          foundNewInOld = i;
        }
      }

      if (foundOldInNew !== -1 && (foundNewInOld === -1 || foundOldInNew <= foundNewInOld)) {
        // Old word found ahead in new - additions before it
        for (let i = 0; i < foundOldInNew; i++) {
          appendToSegment("added", newWords[newIdx + i]);
          addedCount++;
        }
        newIdx += foundOldInNew;
      } else if (foundNewInOld !== -1) {
        // New word found ahead in old - removals before it
        for (let i = 0; i < foundNewInOld; i++) {
          appendToSegment("removed", oldWords[oldIdx + i]);
          removedCount++;
        }
        oldIdx += foundNewInOld;
      } else {
        // No match found - mark as removal and addition
        appendToSegment("removed", oldWords[oldIdx]);
        removedCount++;
        oldIdx++;
        appendToSegment("added", newWords[newIdx]);
        addedCount++;
        newIdx++;
      }
    }
  }

  flushSegment();

  const totalWords = Math.max(oldWords.length, newWords.length);
  const changedWords = addedCount + removedCount;
  const changePercentage = totalWords > 0 ? Math.round((changedWords / totalWords) * 100) : 0;

  return {
    segments,
    addedCount,
    removedCount,
    unchangedCount,
    changePercentage,
  };
}

// Extract key changed sections (sentences/paragraphs that changed)
function extractChangedSections(diff: DiffResult, maxSections: number = 5): { added: string[]; removed: string[] } {
  const added: string[] = [];
  const removed: string[] = [];

  for (const segment of diff.segments) {
    if (segment.type === "added" && segment.text.trim().length > 20) {
      added.push(segment.text.trim().substring(0, 300));
    } else if (segment.type === "removed" && segment.text.trim().length > 20) {
      removed.push(segment.text.trim().substring(0, 300));
    }
  }

  return {
    added: added.slice(0, maxSections),
    removed: removed.slice(0, maxSections),
  };
}

// Summarize changes using LLM
async function summarizeChanges(
  previousText: string | null,
  newText: string,
  sourceName: string,
  lovableApiKey: string,
  diff: DiffResult
): Promise<{ summary: string; impactLevel: string; keyChanges: string[] }> {
  const changedSections = extractChangedSections(diff);
  
  const systemPrompt = `You are a regulatory compliance analyst specializing in iGaming regulations. 
Analyze regulatory text changes and provide a concise summary focused on:
1. What changed (new requirements, removed provisions, modified rules)
2. Business impact (high/medium/low)
3. Key action items for compliance teams

Respond with valid JSON only:
{
  "summary": "Brief summary of what changed (2-3 sentences)",
  "impactLevel": "high" | "medium" | "low",
  "keyChanges": ["List of specific changes or new requirements"]
}`;

  // Include diff context for better analysis
  const diffContext = previousText ? `
CHANGE STATISTICS:
- ${diff.addedCount} words added
- ${diff.removedCount} words removed  
- ${diff.changePercentage}% of content changed

KEY ADDED SECTIONS:
${changedSections.added.map(s => `+ ${s}`).join('\n')}

KEY REMOVED SECTIONS:
${changedSections.removed.map(s => `- ${s}`).join('\n')}
` : '';

  const userPrompt = previousText
    ? `Source: ${sourceName}
${diffContext}

PREVIOUS VERSION (excerpt):
${previousText.substring(0, 2000)}

NEW VERSION (excerpt):
${newText.substring(0, 2000)}

Summarize the regulatory changes between these versions, focusing on the diff statistics and key sections above.`
    : `Source: ${sourceName}

NEW REGULATORY TEXT (first fetch):
${newText.substring(0, 4000)}

Summarize the key regulatory requirements in this document.`;

  try {
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      console.error("LLM API error:", response.status);
      return {
        summary: "Unable to generate summary - LLM error",
        impactLevel: "medium",
        keyChanges: ["Manual review required"],
      };
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";
    
    // Parse JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    
    return {
      summary: content.substring(0, 500),
      impactLevel: "medium",
      keyChanges: ["See full summary"],
    };
  } catch (error) {
    console.error("LLM summarization error:", error);
    return {
      summary: "Error generating summary",
      impactLevel: "medium",
      keyChanges: ["Manual review required"],
    };
  }
}


serve(async (req) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const startTime = Date.now();
  console.log("[regulatory-monitor] Starting regulatory source check...");

  try {
    // Validate authentication (supports both cron and manual invocation)
    const authResult = await validateRequest(req, corsHeaders);
    if (authResult instanceof Response) {
      return authResult;
    }
    
    const isCronInvocation = authResult === "cron";
    const userContext = isCronInvocation ? null : authResult;
    
    console.log(`[regulatory-monitor] Invocation type: ${isCronInvocation ? 'cron' : 'manual'}`);
    if (userContext) {
      console.log(`[regulatory-monitor] User: ${userContext.userId}, Org: ${userContext.organizationId}`);
      const { checkOrgSubscription, subscriptionRequiredResponse } = await import("../_shared/subscription.ts");
      const subCheck = await checkOrgSubscription(userContext.organizationId);
      if (!subCheck.active) {
        console.warn(`[regulatory-monitor] Blocked - subscription gate: ${subCheck.reason}`);
        return subscriptionRequiredResponse(subCheck, corsHeaders);
      }
    }

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const FIRECRAWL_API_KEY = Deno.env.get("FIRECRAWL_API_KEY");

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error("Missing Supabase configuration");
    }

    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Log Firecrawl availability
    if (FIRECRAWL_API_KEY) {
      console.log("[regulatory-monitor] Firecrawl fallback is available");
    } else {
      console.log("[regulatory-monitor] Firecrawl not configured - using direct fetch only");
    }

    // Use service role to bypass RLS for system operations
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Get request body for optional filtering with validation
    let sourceFilter: string | null = null;
    let organizationFilter: string | null = userContext?.organizationId || null;
    
    try {
      const rawBody = await req.json();
      
      // Validate the body if present
      const validationResult = regulatoryMonitorSchema.safeParse(rawBody);
      if (!validationResult.success) {
        const errors = validationResult.error.errors.map(e => `${e.path.join('.')}: ${e.message}`);
        console.log(`[regulatory-monitor] Validation failed:`, errors);
        return new Response(
          JSON.stringify({ error: "Validation failed", details: errors }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      const body = validationResult.data;
      sourceFilter = body?.sourceId || null;
      // Only allow cron jobs to process all organizations
      if (!isCronInvocation && body?.organizationId) {
        // Manual invocation can only access their own org
        organizationFilter = userContext?.organizationId || null;
      }
    } catch {
      // No body or invalid JSON - process based on auth context
    }

    // Fetch enabled regulatory sources
    let query = supabase
      .from("reg_sources")
      .select("id, name, url, organization_id, territory_id, fetch_type, last_checked_at")
      .eq("enabled", true);

    // For manual invocations, restrict to user's organization
    if (organizationFilter) {
      query = query.eq("organization_id", organizationFilter);
    }

    if (sourceFilter) {
      query = query.eq("id", sourceFilter);
    }

    const { data: sources, error: sourcesError } = await query;

    if (sourcesError) {
      console.error("[regulatory-monitor] Error fetching sources:", sourcesError);
      throw sourcesError;
    }

    if (!sources || sources.length === 0) {
      console.log("[regulatory-monitor] No enabled sources to process");
      return new Response(
        JSON.stringify({ message: "No sources to process", processed: 0 }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`[regulatory-monitor] Processing ${sources.length} source(s)`);

    // Group sources by organization for quota checking
    const orgIds = [...new Set(sources.map((s: RegSource) => s.organization_id))];
    const orgQuotas: Record<string, { limit: number; used: number; remaining: number }> = {};

    for (const orgId of orgIds) {
      // Get subscription limits
      const { data: sub } = await supabase
        .from("subscriptions")
        .select("monitored_pages_per_month")
        .eq("organization_id", orgId)
        .maybeSingle();

      const baseLimit = sub?.monitored_pages_per_month ?? 2000;

      // Get current month usage
      const currentMonth = new Date().toISOString().slice(0, 7);
      const { data: usageRow } = await supabase
        .from("usage_monitored_pages")
        .select("count")
        .eq("organization_id", orgId)
        .eq("month", currentMonth)
        .maybeSingle();

      // Get topup grants for this month
      const { data: topups } = await supabase
        .from("topup_grants")
        .select("amount, topup_product_id")
        .eq("organization_id", orgId)
        .eq("month", currentMonth);

      let monitorTopups = 0;
      if (topups) {
        for (const g of topups) {
          if (g.topup_product_id.startsWith("MON_")) monitorTopups += g.amount;
        }
      }

      const totalLimit = baseLimit + monitorTopups;
      const used = usageRow?.count ?? 0;
      orgQuotas[orgId] = { limit: totalLimit, used, remaining: totalLimit - used };
      console.log(`[regulatory-monitor] Org ${orgId} quota: ${used}/${totalLimit} pages used`);
    }

    // Load configurable fallback rules per organization
    const orgFallbackRules: Record<string, Record<string, FallbackThresholds>> = {};
    for (const orgId of orgIds) {
      const { data: rules } = await supabase
        .from("fetch_fallback_rules")
        .select("source_type, min_content_length, min_link_count, min_word_count, min_semantic_density, enabled")
        .eq("organization_id", orgId);
      const byType: Record<string, FallbackThresholds> = {};
      if (rules) {
        for (const r of rules) {
          byType[r.source_type] = {
            min_content_length: r.min_content_length,
            min_link_count: r.min_link_count,
            min_word_count: r.min_word_count,
            min_semantic_density: Number(r.min_semantic_density ?? 0),
            enabled: r.enabled,
          };
        }
      }
      orgFallbackRules[orgId] = byType;
    }

    function thresholdsFor(orgId: string, fetchType: string): FallbackThresholds {
      const byType = orgFallbackRules[orgId] || {};
      return byType[fetchType] || byType["default"] || DEFAULT_THRESHOLDS;
    }
    const results: { sourceId: string; name: string; status: string; changed: boolean; fetchMethod?: string }[] = [];

    for (const source of sources as RegSource[]) {
      // Check if organization has remaining monitored-pages quota
      const quota = orgQuotas[source.organization_id];
      if (quota && quota.remaining <= 0) {
        console.log(`[regulatory-monitor] Skipping ${source.name} - org quota exhausted (${quota.used}/${quota.limit})`);
        results.push({
          sourceId: source.id,
          name: source.name,
          status: "quota_exceeded",
          changed: false,
        });
        continue;
      }
      console.log(`[regulatory-monitor] Processing: ${source.name} (${source.url})`);

      try {
        // Step 1: Fetch the URL content with Firecrawl fallback (gated by org rules)
        const thresholds = thresholdsFor(source.organization_id, source.fetch_type || "html");
        const fetchResult = await fetchWithFallback(source.url, FIRECRAWL_API_KEY, thresholds);

        if (!fetchResult.success) {
          // If auth wall detected, flag the source
          if (fetchResult.authRequired) {
            console.log(`[regulatory-monitor] Flagging ${source.name} as auth_required`);
            await supabase
              .from("reg_sources")
              .update({ 
                auth_required: true, 
                last_checked_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              })
              .eq("id", source.id);
          }

          // Create failed fetch run
          await supabase.from("reg_fetch_runs").insert({
            source_id: source.id,
            status: "error",
            error_message: fetchResult.error || "Fetch failed",
            fetch_method: fetchResult.method,
          });

          results.push({ 
            sourceId: source.id, 
            name: source.name, 
            status: fetchResult.authRequired ? "auth_required" : "fetch_error", 
            changed: false,
            fetchMethod: fetchResult.method,
          });
          continue;
        }

        // Handle 304 Not Modified — no content change, no credit consumed
        if (fetchResult.text === "__NOT_MODIFIED__") {
          console.log(`[regulatory-monitor] 304 cache hit for ${source.name} — skipping, no credit used`);
          await supabase
            .from("reg_sources")
            .update({ last_checked_at: new Date().toISOString() })
            .eq("id", source.id);
          results.push({ 
            sourceId: source.id, 
            name: source.name, 
            status: "not_modified", 
            changed: false,
            fetchMethod: "direct",
          });
          continue;
        }

        const extractedText = fetchResult.text;
        
        // Step 2: Generate checksum
        const checksum = await generateChecksum(extractedText);

        // Step 3: Get the last successful fetch run for comparison
        const { data: lastRun } = await supabase
          .from("reg_fetch_runs")
          .select("id, checksum, extracted_text")
          .eq("source_id", source.id)
          .eq("status", "success")
          .order("fetched_at", { ascending: false })
          .limit(1)
          .single();

        const previousRun = lastRun as FetchRun | null;
        const hasChanged = !previousRun || previousRun.checksum !== checksum;

        // Step 4: Create the fetch run record
        const { data: newFetchRun, error: fetchRunError } = await supabase
          .from("reg_fetch_runs")
          .insert({
            source_id: source.id,
            status: "success",
            checksum,
            extracted_text: extractedText.substring(0, 50000),
            fetch_method: fetchResult.method,
          })
          .select("id")
          .single();

        if (fetchRunError) {
          console.error(`[regulatory-monitor] Error creating fetch run for ${source.name}:`, fetchRunError);
          results.push({ 
            sourceId: source.id, 
            name: source.name, 
            status: "db_error", 
            changed: false,
            fetchMethod: fetchResult.method,
          });
          continue;
        }

        // Step 5: Update last_checked_at on the source
        await supabase
          .from("reg_sources")
          .update({ last_checked_at: new Date().toISOString() })
          .eq("id", source.id);

        // Step 5b: Increment monitored pages usage (1 page fetch = 1 credit)
        const currentMonth = new Date().toISOString().slice(0, 7);
        const { data: existingUsage } = await supabase
          .from("usage_monitored_pages")
          .select("id, count")
          .eq("organization_id", source.organization_id)
          .eq("month", currentMonth)
          .maybeSingle();

        if (existingUsage) {
          await supabase
            .from("usage_monitored_pages")
            .update({ count: existingUsage.count + 1, updated_at: new Date().toISOString() })
            .eq("id", existingUsage.id);
        } else {
          await supabase
            .from("usage_monitored_pages")
            .insert({ organization_id: source.organization_id, month: currentMonth, count: 1 });
        }

        // Update local quota tracker
        if (orgQuotas[source.organization_id]) {
          orgQuotas[source.organization_id].used++;
          orgQuotas[source.organization_id].remaining--;
        }

        if (hasChanged) {
          console.log(`[regulatory-monitor] Change detected for: ${source.name} (via ${fetchResult.method})`);

          // Step 6: Compute incremental diff
          const diff = computeDiff(previousRun?.extracted_text || null, extractedText);
          const changedSections = extractChangedSections(diff);
          
          console.log(`[regulatory-monitor] Diff stats: +${diff.addedCount} -${diff.removedCount} words (${diff.changePercentage}% changed)`);

          // Step 7: Summarize changes with LLM (now includes diff context)
          const summary = await summarizeChanges(
            previousRun?.extracted_text || null,
            extractedText,
            source.name,
            LOVABLE_API_KEY,
            diff
          );

          // Step 8: Create reg_update record with diff data
          const { data: regUpdate, error: updateError } = await supabase
            .from("reg_updates")
            .insert({
              source_id: source.id,
              organization_id: source.organization_id,
              fetch_run_id: newFetchRun.id,
              previous_text: previousRun?.extracted_text?.substring(0, 10000) || null,
              new_text: extractedText.substring(0, 10000),
              summary_json: {
                summary: summary.summary,
                impactLevel: summary.impactLevel,
                keyChanges: summary.keyChanges,
                detectedAt: new Date().toISOString(),
                fetchMethod: fetchResult.method,
                // Diff statistics
                diff: {
                  addedCount: diff.addedCount,
                  removedCount: diff.removedCount,
                  unchangedCount: diff.unchangedCount,
                  changePercentage: diff.changePercentage,
                  // Key changed sections for UI display
                  addedSections: changedSections.added,
                  removedSections: changedSections.removed,
                },
              },
            })
            .select("id")
            .single();

          if (updateError) {
            console.error(`[regulatory-monitor] Error creating reg_update:`, updateError);
          }

          // Step 9: Create review queue item with diff context
          const riskLevel = summary.impactLevel === "high" ? "high" : 
                           summary.impactLevel === "low" ? "low" : "medium";

          const { error: reviewError } = await supabase.from("review_queue").insert({
            organization_id: source.organization_id,
            territory_id: source.territory_id,
            type: "reg_update",
            status: "new",
            risk_level: riskLevel,
            payload_json: {
              sourceId: source.id,
              sourceName: source.name,
              sourceUrl: source.url,
              regUpdateId: regUpdate?.id,
              summary: summary.summary,
              impactLevel: summary.impactLevel,
              keyChanges: summary.keyChanges,
              isFirstFetch: !previousRun,
              fetchMethod: fetchResult.method,
              // Include diff in review queue for quick reference
              diff: {
                addedCount: diff.addedCount,
                removedCount: diff.removedCount,
                changePercentage: diff.changePercentage,
                addedSections: changedSections.added.slice(0, 3), // Top 3 for quick view
                removedSections: changedSections.removed.slice(0, 3),
              },
            },
          });

          if (reviewError) {
            console.error(`[regulatory-monitor] Error creating review item:`, reviewError);
          }

          // Step 10: Trigger impact analysis (fire-and-forget)
          if (regUpdate?.id) {
            const supabaseUrl = Deno.env.get("SUPABASE_URL");
            const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
            if (supabaseUrl && serviceKey) {
              fetch(`${supabaseUrl}/functions/v1/analyze-reg-impact`, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${serviceKey}`,
                },
                body: JSON.stringify({
                  reg_update_id: regUpdate.id,
                  organization_id: source.organization_id,
                }),
              }).catch((e) =>
                console.error("[regulatory-monitor] analyze-reg-impact invoke failed:", e),
              );
            }
          }

          results.push({ 
            sourceId: source.id, 
            name: source.name, 
            status: "success", 
            changed: true,
            fetchMethod: fetchResult.method,
          });
        } else {
          console.log(`[regulatory-monitor] No changes for: ${source.name} (via ${fetchResult.method})`);
          results.push({ 
            sourceId: source.id, 
            name: source.name, 
            status: "success", 
            changed: false,
            fetchMethod: fetchResult.method,
          });
        }
      } catch (sourceError) {
        console.error(`[regulatory-monitor] Error processing ${source.name}:`, sourceError);
        
        // Create error fetch run
        await supabase.from("reg_fetch_runs").insert({
          source_id: source.id,
          status: "error",
          error_message: sourceError instanceof Error ? sourceError.message : "Unknown error",
        });

        results.push({ sourceId: source.id, name: source.name, status: "error", changed: false });
      }
    }

    const elapsed = Date.now() - startTime;
    const changedCount = results.filter(r => r.changed).length;
    const firecrawlCount = results.filter(r => r.fetchMethod === "firecrawl").length;
    
    console.log(`[regulatory-monitor] Completed in ${elapsed}ms. ${changedCount}/${results.length} sources had changes. ${firecrawlCount} used Firecrawl fallback.`);

    return new Response(
      JSON.stringify({
        message: "Regulatory monitoring complete",
        processed: results.length,
        changed: changedCount,
        firecrawl_fallback_used: firecrawlCount,
        elapsed_ms: elapsed,
        results,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("[regulatory-monitor] Fatal error:", error);
    return new Response(
      JSON.stringify({ error: "Regulatory monitoring failed. Please try again later." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
