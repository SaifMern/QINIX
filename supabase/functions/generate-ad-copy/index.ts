import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "https://deno.land/x/zod@v3.23.8/mod.ts";
import { checkOrgSubscription, subscriptionRequiredResponse } from "../_shared/subscription.ts";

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
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Credentials': 'true',
  };
}

// Ad format type
const adFormatSchema = z.enum(["google_ads_search_rsa", "meta_feed", "x_post", "promo_email", "push_notification", "sms", "dsp_display"]);
type AdFormat = z.infer<typeof adFormatSchema>;

// Input validation schema
const campaignGoalSchema = z.enum(["conversion", "reach", "link_clicks", "views", "app_installs", "reactivation"]).optional();

const generateAdCopySchema = z.object({
  territory: z.string()
    .min(2, "Territory code must be at least 2 characters")
    .max(10, "Territory code must be at most 10 characters")
    .regex(/^[A-Z]{2,10}$/, "Territory must be uppercase letters only"),
  territoryName: z.string()
    .min(1, "Territory name is required")
    .max(100, "Territory name must be at most 100 characters"),
  productDetails: z.string()
    .min(10, "Product details must be at least 10 characters")
    .max(2000, "Product details must be at most 2000 characters"),
  adFormat: adFormatSchema,
  channel: z.string().max(50, "Channel must be at most 50 characters").optional(),
  creativity: z.number().min(0).max(100).optional().default(50),
  goal: campaignGoalSchema,
  translateToEnglish: z.boolean().optional().default(false),
  mode: z.enum(["ai", "manual"]).optional().default("ai"),
  // For mode === "manual" the caller submits a single, already-written variant
  // (fields shaped like extractFormatFields output for the chosen adFormat).
  // We route it through the same compliance pipeline instead of generating.
  manualVariant: z.record(z.any()).optional(),
});

// Helper function to validate authentication and organization membership
async function validateRequest(req: Request, corsHeaders: Record<string, string>): Promise<{ userId: string; organizationId: string } | Response> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    console.error("Missing or malformed authorization header");
    return new Response(
      JSON.stringify({ error: "Unauthorized - missing authorization header" }),
      { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  
  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } }
  });

  const token = authHeader.replace("Bearer ", "");
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
  
  if (claimsError || !claimsData?.claims) {
    console.error("Token validation failed:", claimsError?.message || "No claims returned");
    
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      console.error("User auth failed:", authError?.message || "No user returned");
      return new Response(
        JSON.stringify({ error: "Unauthorized - invalid token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    
    const orgId = await resolveOrganizationId(supabase, user.id);
    if (!orgId) {
      console.error("Membership check failed: no org for user", user.id);
      return new Response(
        JSON.stringify({ error: "Forbidden - not a member of any organization" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Auth successful via getUser for user:", user.id);
    return { userId: user.id, organizationId: orgId };
  }

  const userId = claimsData.claims.sub as string;
  console.log("Auth successful via getClaims for user:", userId);

  const orgId = await resolveOrganizationId(supabase, userId);
  if (!orgId) {
    console.error("Membership check failed: no org for user", userId);
    return new Response(
      JSON.stringify({ error: "Forbidden - not a member of any organization" }),
      { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  return { userId, organizationId: orgId };
}

const DEMO_COMPANY_ORG_ID = "a1b2c3d4-e5f6-7890-abcd-ef1234567890";

async function resolveOrganizationId(supabase: any, userId: string): Promise<string | null> {
  try {
    const { data: isSuper } = await supabase.rpc("is_super_admin", { _user_id: userId });
    if (isSuper === true) return DEMO_COMPANY_ORG_ID;
  } catch (_) { /* fall through */ }

  const { data: membership } = await supabase
    .from("organization_memberships")
    .select("organization_id")
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  return membership?.organization_id ?? null;
}

interface ComplianceRule {
  id: string;
  name: string;
  required: boolean;
  check: string;
  category: "territory" | "platform" | "content";
}

// Territory-specific compliance rules
const territoryRules: Record<string, ComplianceRule[]> = {
  BR: [
    { id: "age_warning", name: "18+ Age Warning", required: true, check: "Must include '18+' or 'maiores de 18'", category: "territory" },
    { id: "responsible_gambling", name: "Responsible Gambling Message", required: true, check: "Must include 'jogue com responsabilidade' or similar", category: "territory" },
    { id: "tc_reference", name: "Terms & Conditions Reference", required: true, check: "Must include T&C reference", category: "territory" },
    { id: "helpline", name: "Gambling Helpline", required: true, check: "Should reference gambling help resources", category: "territory" },
    { id: "no_guarantees", name: "No Profit Guarantees", required: true, check: "Must not promise guaranteed winnings", category: "content" },
  ],
  UK: [
    { id: "age_warning", name: "18+ Age Warning", required: true, check: "Must include '18+' prominently", category: "territory" },
    { id: "begambleaware", name: "BeGambleAware Reference", required: true, check: "Must include BeGambleAware.org", category: "territory" },
    { id: "tc_reference", name: "Terms & Conditions", required: true, check: "Must include T&Cs apply", category: "territory" },
    { id: "responsible_gambling", name: "Responsible Gambling", required: true, check: "Must include responsible gambling message", category: "territory" },
    { id: "no_urgency", name: "No False Urgency", required: true, check: "Must not create false sense of urgency", category: "content" },
  ],
  DE: [
    { id: "age_warning", name: "18+ Alterwarnung", required: true, check: "Must include '18+' or 'ab 18 Jahren'", category: "territory" },
    { id: "spielsucht", name: "Spielsucht Warning", required: true, check: "Must reference addiction help (Spielsucht)", category: "territory" },
    { id: "tc_reference", name: "AGB Reference", required: true, check: "Must include AGB/Terms reference", category: "territory" },
    { id: "responsible_gambling", name: "Verantwortungsvolles Spielen", required: true, check: "Must include responsible gambling in German", category: "territory" },
    { id: "license_info", name: "License Information", required: false, check: "Should mention regulatory license", category: "territory" },
  ],
  ON: [
    { id: "age_warning", name: "19+ Age Warning", required: true, check: "Must include '19+' (Ontario legal age)", category: "territory" },
    { id: "responsible_gambling", name: "Responsible Gambling", required: true, check: "Must include responsible gambling message", category: "territory" },
    { id: "connex_ontario", name: "ConnexOntario Reference", required: true, check: "Must reference ConnexOntario.ca or 1-866-531-2600", category: "territory" },
    { id: "tc_reference", name: "Terms & Conditions", required: true, check: "Must include T&Cs apply", category: "territory" },
    { id: "igaming_ontario", name: "iGaming Ontario Compliance", required: true, check: "Must comply with iGaming Ontario standards", category: "territory" },
  ],
  US: [
    { id: "age_warning", name: "21+ Age Warning", required: true, check: "Must include '21+' (varies by state)", category: "territory" },
    { id: "responsible_gambling", name: "Responsible Gambling", required: true, check: "Must include responsible gambling message", category: "territory" },
    { id: "state_specific", name: "State Availability", required: true, check: "Must mention state-specific availability/restrictions", category: "territory" },
    { id: "ncpg_helpline", name: "NCPG Helpline", required: true, check: "Must include 1-800-GAMBLER or similar helpline", category: "territory" },
    { id: "tc_reference", name: "Terms & Conditions", required: true, check: "Must include T&Cs apply", category: "territory" },
    { id: "no_guarantees", name: "No Profit Guarantees", required: true, check: "Must not promise guaranteed winnings", category: "content" },
  ],
  SE: [
    { id: "age_warning", name: "18+ Åldersgräns", required: true, check: "Must include '18+' prominently", category: "territory" },
    { id: "spelpaus", name: "Spelpaus Reference", required: true, check: "Must reference Spelpaus.se self-exclusion", category: "territory" },
    { id: "stodlinjen", name: "Stödlinjen Reference", required: true, check: "Must include Stödlinjen.se helpline", category: "territory" },
    { id: "responsible_gambling", name: "Ansvarsfullt Spelande", required: true, check: "Must include responsible gambling in Swedish", category: "territory" },
    { id: "license_info", name: "Swedish License", required: true, check: "Must reference Swedish Gambling Authority license", category: "territory" },
  ],
  ES: [
    { id: "age_warning", name: "18+ Advertencia", required: true, check: "Must include '18+' or 'mayores de 18'", category: "territory" },
    { id: "dgoj_compliance", name: "DGOJ Compliance", required: true, check: "Must comply with DGOJ advertising rules", category: "territory" },
    { id: "responsible_gambling", name: "Juego Responsable", required: true, check: "Must include 'juega con responsabilidad'", category: "territory" },
    { id: "fejar_helpline", name: "FEJAR Helpline", required: true, check: "Should reference FEJAR or jugarbien.es", category: "territory" },
    { id: "tc_reference", name: "Términos y Condiciones", required: true, check: "Must include T&C reference", category: "territory" },
  ],
  PT: [
    { id: "age_warning", name: "18+ Aviso", required: true, check: "Must include '18+' or 'maiores de 18'", category: "territory" },
    { id: "srij_compliance", name: "SRIJ Compliance", required: true, check: "Must comply with SRIJ regulations", category: "territory" },
    { id: "responsible_gambling", name: "Jogo Responsável", required: true, check: "Must include 'jogue com responsabilidade'", category: "territory" },
    { id: "helpline", name: "Linha Vida SOS Jogo", required: true, check: "Should reference Linha Vida helpline", category: "territory" },
    { id: "tc_reference", name: "Termos e Condições", required: true, check: "Must include T&C reference", category: "territory" },
  ],
  AR: [
    { id: "age_warning", name: "18+ Advertencia", required: true, check: "Must include '18+' or 'mayores de 18'", category: "territory" },
    { id: "lotba_compliance", name: "LOTBA/Provincial Compliance", required: true, check: "Must comply with provincial regulations", category: "territory" },
    { id: "responsible_gambling", name: "Juego Responsable", required: true, check: "Must include responsible gambling message in Spanish", category: "territory" },
    { id: "tc_reference", name: "Términos y Condiciones", required: true, check: "Must include T&C reference", category: "territory" },
    { id: "no_guarantees", name: "Sin Garantías", required: true, check: "Must not promise guaranteed winnings", category: "content" },
  ],
  MX: [
    { id: "age_warning", name: "18+ Advertencia", required: true, check: "Must include '18+' or 'mayores de 18'", category: "territory" },
    { id: "segob_compliance", name: "SEGOB Compliance", required: true, check: "Must comply with SEGOB permit requirements", category: "territory" },
    { id: "responsible_gambling", name: "Juego Responsable", required: true, check: "Must include 'juega con responsabilidad'", category: "territory" },
    { id: "tc_reference", name: "Términos y Condiciones", required: true, check: "Must include T&C reference", category: "territory" },
    { id: "permit_reference", name: "Permit Reference", required: false, check: "Should reference operating permit", category: "territory" },
  ],
  PE: [
    { id: "age_warning", name: "18+ Advertencia", required: true, check: "Must include '18+' or 'mayores de 18'", category: "territory" },
    { id: "mincetur_compliance", name: "MINCETUR Compliance", required: true, check: "Must comply with MINCETUR regulations", category: "territory" },
    { id: "responsible_gambling", name: "Juego Responsable", required: true, check: "Must include responsible gambling message", category: "territory" },
    { id: "tc_reference", name: "Términos y Condiciones", required: true, check: "Must include T&C reference", category: "territory" },
    { id: "no_guarantees", name: "Sin Garantías", required: true, check: "Must not promise guaranteed winnings", category: "content" },
  ],
};

// Platform-specific constraints for each ad format
const platformConstraints: Record<AdFormat, ComplianceRule[]> = {
  google_ads_search_rsa: [
    { id: "headline_count", name: "Headline Count (3-15)", required: true, check: "Must have 3-15 headlines (8+ recommended for 2026)", category: "platform" },
    { id: "headline_length", name: "Headline Length (≤30)", required: true, check: "Each headline must be ≤30 characters", category: "platform" },
    { id: "description_count", name: "Description Count (2-4)", required: true, check: "Must have 2-4 descriptions (4 recommended for 2026)", category: "platform" },
    { id: "description_length", name: "Description Length (≤90)", required: true, check: "Each description must be ≤90 characters", category: "platform" },
    { id: "business_name_length", name: "Business Name (≤25)", required: false, check: "Business name must be ≤25 characters if present", category: "platform" },
    { id: "path_length", name: "Display Path (≤15 each)", required: false, check: "Each display path must be ≤15 characters if present", category: "platform" },
  ],
  meta_feed: [
    { id: "primary_texts_count", name: "Primary Texts (1-5)", required: true, check: "Must have 1-5 primary text variations (5 recommended for Advantage+)", category: "platform" },
    { id: "primary_text_length", name: "Primary Text (≤500)", required: true, check: "Each primary text must be ≤500 characters (feed truncates after ~125)", category: "platform" },
    { id: "headlines_count", name: "Headlines (1-5)", required: true, check: "Must have 1-5 headline variations (5 recommended for Advantage+)", category: "platform" },
    { id: "headline_length", name: "Headline (≤40)", required: true, check: "Each headline must be ≤40 characters", category: "platform" },
    { id: "description_length", name: "Description (≤30)", required: false, check: "Description must be ≤30 characters if present", category: "platform" },
  ],
  x_post: [
    { id: "post_length", name: "Post Length (≤280)", required: true, check: "Post text must be ≤280 characters", category: "platform" },
  ],
  promo_email: [
    { id: "subject_length", name: "Subject (≤50)", required: true, check: "Subject must be ≤50 characters", category: "platform" },
    { id: "preheader_length", name: "Preheader (≤90)", required: true, check: "Preheader must be ≤90 characters", category: "platform" },
    { id: "headline_length", name: "Headline (≤45)", required: true, check: "Headline must be ≤45 characters", category: "platform" },
    { id: "body_word_count", name: "Body (80-180 words)", required: true, check: "Body must be 80-180 words", category: "platform" },
    { id: "bullets_count", name: "Bullets (3-5)", required: false, check: "If present, must have 3-5 bullets", category: "platform" },
    { id: "cta_text_length", name: "CTA (2-5 words)", required: true, check: "CTA must be 2-5 words", category: "platform" },
    { id: "footer_compliance", name: "Compliance Footer", required: true, check: "Must include territory-based compliance footer", category: "platform" },
  ],
  push_notification: [
    { id: "title_length", name: "Title (≤50)", required: true, check: "Title must be ≤50 characters", category: "platform" },
    { id: "body_length", name: "Body (≤178)", required: true, check: "Body must be ≤178 characters (iOS 16+ expanded standard)", category: "platform" },
  ],
  sms: [
    { id: "message_length", name: "Message (≤160)", required: true, check: "Full message including opt-out must be ≤160 characters (single-segment GSM)", category: "platform" },
    { id: "opt_out", name: "Opt-out Text", required: true, check: "Must include opt-out instructions (e.g. Reply STOP)", category: "platform" },
  ],
  dsp_display: [
    { id: "title_length", name: "Title (≤30)", required: true, check: "Title must be ≤30 characters", category: "platform" },
    { id: "description_length", name: "Description (≤90)", required: true, check: "Description must be ≤90 characters", category: "platform" },
    { id: "advertiser_name_length", name: "Advertiser Name (≤25)", required: false, check: "Advertiser name must be ≤25 characters if present", category: "platform" },
    { id: "cta_text_length", name: "CTA (≤15)", required: false, check: "CTA text must be ≤15 characters if present", category: "platform" },
  ],
};

// Prohibited claims that apply to all territories
const prohibitedClaims = [
  { id: "guaranteed_wins", name: "No Guaranteed Wins", pattern: /guaranteed?\s*(win|profit|return|money)/i, check: "Must not promise guaranteed winnings" },
  { id: "risk_free", name: "No Risk-Free Claims", pattern: /risk[- ]?free|no\s*risk/i, check: "Must not claim 'risk-free'" },
  { id: "sure_thing", name: "No 'Sure Thing' Claims", pattern: /sure\s*(thing|bet|win)|can't\s*lose/i, check: "Must not imply certainty of winning" },
  { id: "easy_money", name: "No Easy Money Claims", pattern: /easy\s*money|get\s*rich\s*quick/i, check: "Must not promise easy money" },
  { id: "no_lose", name: "No 'Never Lose' Claims", pattern: /never\s*lose|always\s*win/i, check: "Must not claim you never lose" },
];

// Format-specific prompt instructions
export function getFormatPrompt(adFormat: AdFormat): string {
  switch (adFormat) {
    case "google_ads_search_rsa":
      return `OUTPUT FORMAT: Google Ads Responsive Search Ad (RSA) — 2026 Standard
Generate a JSON object with:
- "headlines": array of 8-10 headlines, each MUST be ≤30 characters. Provide 8-10 for "Good" or "Excellent" ad strength (2026 best practice).
- "descriptions": array of 3-4 descriptions, each MUST be ≤90 characters. Provide all 4 for optimal performance.
- "business_name": optional business name (≤25 chars), shown at top of ad on some placements
- "path1": optional first display path (≤15 chars), shown after domain in URL
- "path2": optional second display path (≤15 chars), shown after domain in URL

Character limits are STRICT — no exceptions. Count carefully.
Each headline must make sense independently and next to any other headline (Google tests combinations).
Each description must be self-contained (they appear in either position).
Include compliance elements distributed across headlines and descriptions.`;

    case "meta_feed":
      return `OUTPUT FORMAT: Meta Feed Ad (Facebook/Instagram) — 2026 Advantage+ Standard
Generate a JSON object with:
- "primary_texts": array of 3-5 distinct primary text variations. Each MUST be ≤500 characters. Provide 5 for Advantage+ "Fully optimized" status. Note: feed truncates after ~125 chars with "See More".
- "headlines": array of 3-5 distinct headline variations. Each MUST be ≤40 characters. Provide 5 for Advantage+ "Fully optimized" status.
- "description": optional link description, MUST be ≤30 characters (single string, can be empty)

Character limits are STRICT — no exceptions. Count carefully.
Each primary text and headline must work independently (Meta tests combinations).
Include all compliance elements within the primary_texts.`;

    case "x_post":
      return `OUTPUT FORMAT: X (Twitter) Promoted Post — 2026 Standard
Generate a JSON object with:
- "post_text": complete tweet text, MUST be ≤280 characters

Character limit is STRICT — no exceptions. Count carefully.
Include all compliance elements within the post text.
Can use hashtags sparingly. Use line breaks for readability.`;

    case "promo_email":
      return `OUTPUT FORMAT: Promotional Email for iGaming — 2026 Standard
Generate a JSON object with:
- "subject": email subject line, MUST be ≤50 characters
- "preheader": preview/second subject, MUST be ≤90 characters
- "headline": email headline, MUST be ≤45 characters
- "body": email body text, MUST be 80-180 words. Short, scannable, persuasive.
- "bullets": array of 3-5 bullet points highlighting key benefits (optional but recommended)
- "cta_text": call-to-action button text, MUST be 2-5 words
- "cta_url_placeholder": a placeholder URL like "https://example.com/offer"
- "footer_compliance_line": territory-specific compliance/legal footer (REQUIRED, include age restriction, responsible gambling, helpline)
- "secondary_cta_text": optional secondary CTA text (2-5 words)
- "secondary_cta_url_placeholder": optional secondary CTA URL placeholder

EMAIL TEMPLATE TYPE: You MUST generate one variant for EACH of these 3 iGaming email templates:
1) "Welcome / Reactivation" — warm, simple, low friction, welcoming tone
2) "Deposit Bonus / Promo" — if allowed by territory rules; otherwise reframe as engagement offer
3) "Event-based" — tied to sports match, tournament, or weekend event

Character/word limits are STRICT — no exceptions. Count carefully.
Include all compliance elements in the footer_compliance_line.`;

    case "push_notification":
      return `OUTPUT FORMAT: Push Notification (Mobile/Web) — 2026 Standard
Generate a JSON object with:
- "title": notification title, MUST be ≤50 characters
- "body": notification body text, MUST be ≤178 characters (iOS 16+ expanded notification standard)
- "cta_url_placeholder": optional deep link URL placeholder like "https://example.com/offer"

Character limits are STRICT — no exceptions. Count carefully.
Compliance elements (age restriction, responsible gambling) MUST fit within the title or body.
Push notifications are short — be punchy and direct while remaining compliant.`;

    case "sms":
      return `OUTPUT FORMAT: SMS Message — 2026 Standard
Generate a JSON object with:
- "message": full SMS text including compliance disclaimers, MUST be ≤160 characters total (single-segment GSM)
- "opt_out_text": opt-out instruction text (e.g. "Reply STOP to unsubscribe")

The 160 character limit is STRICT and applies to the message field only (opt_out_text is appended separately by the sending platform).
Include age restriction and responsible gambling reference within the message.
Be extremely concise — every character counts.`;

    case "dsp_display":
      return `OUTPUT FORMAT: DSP Display Ad (Programmatic) — 2026 Standard
Generate a JSON object with:
- "title": short headline / title, MUST be ≤30 characters
- "description": ad description, MUST be ≤90 characters
- "advertiser_name": optional advertiser/brand name (≤25 chars)
- "cta_text": optional call-to-action label (≤15 chars, e.g. "Play Now", "Join", "Learn More")
- "cta_url_placeholder": optional landing URL placeholder like "https://example.com/offer"

Character limits are STRICT — no exceptions. Count carefully.
This creative will be served programmatically across DSPs (DV360, The Trade Desk, Xandr, StackAdapt).
Include all required compliance elements (age restriction, responsible gambling reference) within the title or description.`;
  }
}

serve(async (req) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authResult = await validateRequest(req, corsHeaders);
    if (authResult instanceof Response) {
      return authResult;
    }
    
    console.log(`[generate-ad-copy] Request from user: ${authResult.userId}, org: ${authResult.organizationId}`);

    const subCheck = await checkOrgSubscription(authResult.organizationId);
    if (!subCheck.active) {
      console.warn(`[generate-ad-copy] Blocked - subscription gate: ${subCheck.reason}`);
      return subscriptionRequiredResponse(subCheck, corsHeaders);
    }

    // === AI generations quota enforcement ===
    {
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const quotaAdmin = createClient(supabaseUrl, serviceKey);
      const monthKey = new Date().toISOString().slice(0, 7);

      const { data: planSub } = await quotaAdmin
        .from("subscriptions")
        .select("ai_generations_per_month")
        .eq("organization_id", authResult.organizationId)
        .maybeSingle();

      const baseQuota = planSub?.ai_generations_per_month ?? 0;

      const { data: aiGrants } = await quotaAdmin
        .from("topup_grants")
        .select("amount, topup_product_id")
        .eq("organization_id", authResult.organizationId)
        .eq("month", monthKey);

      const topupTotal = (aiGrants ?? [])
        .filter((g: any) => typeof g.topup_product_id === "string" && g.topup_product_id.startsWith("AI_"))
        .reduce((sum: number, g: any) => sum + (g.amount || 0), 0);

      const totalAllowed = baseQuota + topupTotal;

      const { data: usageRow } = await quotaAdmin
        .from("usage_ai_generations")
        .select("count")
        .eq("organization_id", authResult.organizationId)
        .eq("month", monthKey)
        .maybeSingle();
      const used = usageRow?.count ?? 0;

      // Treat very high quota (>= 1B, used by Demo / super-admin) as unlimited
      const isUnlimited = baseQuota >= 100_000_000;

      if (!isUnlimited && used >= totalAllowed) {
        return new Response(
          JSON.stringify({
            error: `You've used all ${totalAllowed} AI generations for this month. Buy a top-up pack or upgrade your plan to continue.`,
            code: "ai_quota_exceeded",
            quota: { base: baseQuota, topup: topupTotal, used, total: totalAllowed },
          }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ error: "Invalid JSON in request body" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const validationResult = generateAdCopySchema.safeParse(rawBody);
    if (!validationResult.success) {
      const errors = validationResult.error.errors.map(e => `${e.path.join('.')}: ${e.message}`);
      console.log(`[generate-ad-copy] Validation failed:`, errors);
      return new Response(
        JSON.stringify({ error: "Validation failed", details: errors }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { territory, territoryName, productDetails, adFormat, channel, creativity = 50, goal, translateToEnglish = false, mode = "ai", manualVariant } = validationResult.data;

    if (mode === "manual" && (!manualVariant || typeof manualVariant !== "object")) {
      return new Response(
        JSON.stringify({ error: "manualVariant is required when mode is 'manual'" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const normalizedProductDetails = productDetails.trim();
    // Wider temperature curve: 0.35 -> 1.15 (was 0.3 -> 1.2 but capped by top_p).
    const temperature = 0.35 + (creativity / 100) * 0.8;
    const topP = 0.85 + (creativity / 100) * 0.14; // 0.85 -> 0.99
    // Penalties reward novel wording as creativity increases.
    const presencePenalty = (creativity / 100) * 0.7;
    const frequencyPenalty = (creativity / 100) * 0.5;
    console.log(`[generate-ad-copy] Format: ${adFormat}, Creativity: ${creativity}%, Temp: ${temperature.toFixed(2)}, Top-P: ${topP.toFixed(2)}, PresPen: ${presencePenalty.toFixed(2)}, FreqPen: ${frequencyPenalty.toFixed(2)}, Product length: ${normalizedProductDetails.length}`);

    // --- Fetch relevant Knowledge Base policies for this org/territory/channel ---
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    // Track everything we inject so the UI/tests can verify end-to-end wiring.
    const contextSummary = {
      brand_profile_applied: false,
      brand_name: null as string | null,
      kb_policies_count: 0,
      insights_count: 0,
      brand_samples_count: 0,
      feedback_signals_count: 0,
      feedback_rules_count: 0,
      territory_rules_count: 0,
      platform_rules_count: 0,
      temperature,
      top_p: topP,
      presence_penalty: presencePenalty,
      frequency_penalty: frequencyPenalty,
      creativity,
      model: "google/gemini-3-flash-preview",
    };

    let kbPoliciesText = "";
    try {
      // Look up the territory ID from the code
      const { data: territoryRow } = await adminClient
        .from("territories")
        .select("id")
        .eq("code", territory)
        .single();

      if (territoryRow) {
        // Build query: org + territory + active policies
        let kbQuery = adminClient
          .from("knowledge_base_docs")
          .select("title, content_text, channel, product_type, effective_date")
          .eq("organization_id", authResult.organizationId)
          .eq("territory_id", territoryRow.id)
          .eq("is_active", true)
          .order("effective_date", { ascending: false, nullsFirst: false })
          .limit(10);

        // Optionally filter by channel if the ad format maps to one
        const channelMap: Record<string, string> = {
          google_ads_search_rsa: "search_ads",
          meta_feed: "social",
          x_post: "social",
          promo_email: "email",
          push_notification: "push",
          sms: "sms",
          dsp_display: "display",
        };
        const mappedChannel = channel || channelMap[adFormat];
        // We fetch policies matching the channel OR with no channel (general policies)

        const { data: kbDocs, error: kbError } = await kbQuery;

        if (kbError) {
          console.error("[generate-ad-copy] KB fetch error:", kbError.message);
        } else if (kbDocs && kbDocs.length > 0) {
          // Filter client-side: matching channel or general (null channel), and matching product_type or general
          const relevantDocs = kbDocs.filter(doc => {
            const channelMatch = !doc.channel || doc.channel === mappedChannel;
            return channelMatch;
          });

          if (relevantDocs.length > 0) {
            const policySummaries = relevantDocs.map(doc => {
              let summary = `### ${doc.title}`;
              if (doc.channel) summary += ` [Channel: ${doc.channel}]`;
              if (doc.product_type) summary += ` [Product: ${doc.product_type}]`;
              if (doc.effective_date) summary += ` [Effective: ${doc.effective_date}]`;
              summary += `\n${doc.content_text}`;
              return summary;
            }).join("\n\n");

            kbPoliciesText = `\nORGANIZATION-SPECIFIC POLICY RESTRICTIONS:\nThe following internal compliance policies MUST be followed. These are additional restrictions set by the organization's compliance team. Violations of these policies will result in rejection during review.\n\n${policySummaries}\n`;
            contextSummary.kb_policies_count = relevantDocs.length;
            console.log(`[generate-ad-copy] Injected ${relevantDocs.length} KB policies into prompt`);
          }
        }
      }
    } catch (kbErr) {
      console.error("[generate-ad-copy] KB lookup error:", kbErr);
      // Non-fatal: continue without KB policies
    }

    // Inject team-validated insights from past Ask Regulatory Q&A
    let insightsText = "";
    try {
      const { data: insights } = await adminClient
        .from("regulatory_insights")
        .select("question, answer, upvotes, downvotes")
        .eq("organization_id", authResult.organizationId)
        .eq("is_active", true)
        .order("upvotes", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(5);
      const useful = (insights || []).filter((i: any) => (i.upvotes - i.downvotes) >= 0);
      if (useful.length > 0) {
        insightsText = `\nTEAM-LEARNED INSIGHTS (from prior compliance Q&A):\nApply these team-validated learnings where relevant. Do not contradict them unless current sources clearly override.\n\n${useful
          .map((i: any) => `Q: ${i.question.slice(0, 200)}\nA: ${i.answer.slice(0, 600)}`)
          .join("\n\n")}\n`;
        contextSummary.insights_count = useful.length;
      }
    } catch (e) {
      console.error("[generate-ad-copy] insights lookup error:", e);
    }
 
    // --- Fetch brand profile (Brand Hub) ---
    let brandText = "";
    let brandProfileId: string | null = null;
    try {
      const { data: brand } = await adminClient
        .from("brand_profiles")
        .select("id, brand_name, tagline, positioning, mission, audience, voice, rules, apply_to_ad_generator")
        .eq("organization_id", authResult.organizationId)
        .maybeSingle();
      if (brand && brand.apply_to_ad_generator !== false) {
        brandProfileId = (brand as any).id ?? null;
        const v = (brand as any).voice || {};
        const r = (brand as any).rules || {};
        const lines: string[] = [];
        if (brand.brand_name) lines.push(`Brand: ${brand.brand_name}`);
        if (brand.tagline) lines.push(`Tagline: ${brand.tagline}`);
        if (brand.positioning) lines.push(`Positioning: ${brand.positioning}`);
        if (brand.mission) lines.push(`Mission: ${brand.mission}`);
        if (brand.audience) lines.push(`Audience: ${brand.audience}`);
        if (v.adjectives?.length) lines.push(`Tone adjectives: ${v.adjectives.join(", ")}`);
        if (v.do?.length) lines.push(`DO: ${v.do.join("; ")}`);
        if (v.dont?.length) lines.push(`DON'T: ${v.dont.join("; ")}`);
        if (v.examples?.length) lines.push(`On-brand example phrases:\n- ${v.examples.join("\n- ")}`);
        if (r.forbidden_words?.length) lines.push(`Brand-forbidden words (never use): ${r.forbidden_words.join(", ")}`);
        if (r.required_disclaimers?.length) lines.push(`Required disclaimers: ${r.required_disclaimers.join(" | ")}`);
        if (r.preferred_ctas?.length) lines.push(`Preferred CTA language: ${r.preferred_ctas.join(", ")}`);
        if (lines.length) {
          brandText = `\nBRAND PROFILE (must shape every variant — tone, wording, CTAs):\n${lines.join("\n")}\n`;
          contextSummary.brand_profile_applied = true;
          contextSummary.brand_name = brand.brand_name ?? null;
          console.log("[generate-ad-copy] Injected brand profile into prompt");
        }
      }
    } catch (brandErr) {
      console.error("[generate-ad-copy] brand profile lookup error:", brandErr);
    }

    // --- Fetch brand samples (scraped/uploaded tone-of-voice references) ---
    let brandSamplesText = "";
    try {
      const mappedChannelForSamples: Record<string, string> = {
        google_ads_search_rsa: "search_ads",
        meta_feed: "social",
        x_post: "social",
        promo_email: "email",
        push_notification: "push",
        sms: "sms",
        dsp_display: "display",
      };
      const wantedChannel = channel || mappedChannelForSamples[adFormat];

      let sampleQuery = adminClient
        .from("brand_samples")
        .select("content, source, channel, note")
        .eq("organization_id", authResult.organizationId)
        .order("created_at", { ascending: false })
        .limit(8);
      if (brandProfileId) {
        sampleQuery = sampleQuery.eq("brand_profile_id", brandProfileId);
      }

      const { data: samples } = await sampleQuery;
      if (samples && samples.length > 0) {
        // Prefer samples matching the resolved channel first, then general.
        const ranked = [...samples].sort((a: any, b: any) => {
          const aMatch = a.channel === wantedChannel ? 0 : a.channel ? 2 : 1;
          const bMatch = b.channel === wantedChannel ? 0 : b.channel ? 2 : 1;
          return aMatch - bMatch;
        }).slice(0, 5);

        const rendered = ranked
          .map((s: any, idx: number) => {
            const label = [s.source, s.channel].filter(Boolean).join(" · ") || `sample ${idx + 1}`;
            const note = s.note ? ` (${s.note})` : "";
            const body = String(s.content || "").slice(0, 600);
            return `— [${label}]${note}\n${body}`;
          })
          .join("\n\n");

        brandSamplesText = `\nBRAND TONE-OF-VOICE SAMPLES (real prior copy from this brand — mirror cadence, vocabulary, and register, NOT the exact wording):\n${rendered}\n`;
        contextSummary.brand_samples_count = ranked.length;
        console.log(`[generate-ad-copy] Injected ${ranked.length} brand samples into prompt`);
      }
    } catch (sampleErr) {
      console.error("[generate-ad-copy] brand samples lookup error:", sampleErr);
    }

    // --- Fetch recent human feedback (thumbs up/down on prior generations) ---
    // Learn from what marketers/compliance rated as good/bad for this brand & format,
    // and use downvoted openings to enforce freshness (don't repeat rejected patterns).
    let feedbackText = "";
    try {
      const { data: feedbackRows } = await adminClient
        .from("ad_copy_feedback")
        .select("rating, reason, tags, headline_snippet, body_snippet, format, created_at")
        .eq("organization_id", authResult.organizationId)
        .order("created_at", { ascending: false })
        .limit(60);

      if (feedbackRows && feedbackRows.length > 0) {
        // Prefer feedback for the same ad format; fall back to any format.
        const sameFmt = feedbackRows.filter((r: any) => r.format === adFormat);
        const pool = sameFmt.length >= 4 ? sameFmt : feedbackRows;

        const ups = pool.filter((r: any) => r.rating === "up").slice(0, 6);
        const downs = pool.filter((r: any) => r.rating === "down").slice(0, 8);

        // Fallback: feedback is only actionable when there is a free-text reason.
        // If the org has thumbs-up/down ratings but no reasons, omit both the raw
        // human-feedback block and the distilled CREATIVE CONSTRAINTS block so the
        // prompt stays clean and the model does not invent rules from tags alone.
        const hasReasons = [...ups, ...downs].some((r: any) => r.reason);
        if (!hasReasons) {
          contextSummary.feedback_signals_count = ups.length + downs.length;
          contextSummary.feedback_rules_count = 0;
          console.log(`[generate-ad-copy] ${ups.length + downs.length} feedback ratings but no reasons; omitting feedback learning block`);
        } else {
          // Render each signal with the human reason on its own line so the
          // model treats the marketer's explanation as a first-class instruction,
          // not a bracketed afterthought.
          const fmtRow = (r: any) => {
            const snippet = (r.headline_snippet || r.body_snippet || "").slice(0, 200);
            const tagLine = r.tags?.length ? `    tags: ${r.tags.join(", ")}` : "";
            const reasonLine = r.reason
              ? `    reason: ${String(r.reason).slice(0, 500)}`
              : "";
            return ["  • ad: \"" + snippet + "\"", tagLine, reasonLine]
              .filter(Boolean)
              .join("\n");
          };

          const parts: string[] = [];
          if (ups.length) {
            parts.push(
              `WHAT THE TEAM LIKED — mirror the cadence, tone, and hook shape described in each "reason". Do NOT copy wording verbatim.\n${ups.map(fmtRow).join("\n\n")}`,
            );
          }
          if (downs.length) {
            parts.push(
              `WHAT THE TEAM REJECTED — the "reason" tells you exactly why. Never repeat these openings, phrasings, tones, or cliché patterns; actively steer clear of the specific issues called out.\n${downs.map(fmtRow).join("\n\n")}`,
            );
          }

          feedbackText = `\nHUMAN FEEDBACK LEARNINGS (from prior ad generations in this org):\n${parts.join("\n\n")}\n`;
          contextSummary.feedback_signals_count = ups.length + downs.length;
          console.log(`[generate-ad-copy] Injected ${ups.length} up / ${downs.length} down feedback signals`);

          // --- Distill free-text reasons into explicit DO/DON'T creative rules ---
          // Reasons are messy prose ("hook felt tired", "avoid 'unleash'"). We ask a
          // small LLM pass to convert them into short imperative rules the main
          // generator can obey deterministically, then inject as a top-priority block.
          try {
            const reasonPayload = {
              liked: ups
                .filter((r: any) => r.reason)
                .map((r: any) => ({ reason: String(r.reason).slice(0, 500), tags: r.tags || [] })),
              rejected: downs
                .filter((r: any) => r.reason)
                .map((r: any) => ({ reason: String(r.reason).slice(0, 500), tags: r.tags || [] })),
            };

            const distillRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
              method: "POST",
              headers: {
                Authorization: `Bearer ${LOVABLE_API_KEY}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                model: "google/gemini-3-flash-preview",
                temperature: 0.2,
                response_format: { type: "json_object" },
                messages: [
                  {
                    role: "system",
                    content:
                      "You convert marketer/compliance feedback on ad copy into short, imperative creative rules for an ad-copy generator. Output STRICT JSON: {\"do\":string[],\"dont\":string[]}. Each rule must be one concise sentence (<=140 chars), specific and actionable, phrased as a command (e.g. 'Open with a concrete number, not a superlative'). Deduplicate, merge near-duplicates, drop vague sentiment ('meh', 'nice'). Max 8 rules per list. If a bucket has no usable signal, return an empty array.",
                  },
                  {
                    role: "user",
                    content: `Ad format: ${adFormat}\nTerritory: ${territoryName || territory}\n\nLIKED FEEDBACK (extract as DO rules):\n${JSON.stringify(reasonPayload.liked, null, 2)}\n\nREJECTED FEEDBACK (extract as DON'T rules):\n${JSON.stringify(reasonPayload.rejected, null, 2)}`,
                  },
                ],
              }),
            });

            if (distillRes.ok) {
              const distillJson = await distillRes.json();
              const raw = distillJson?.choices?.[0]?.message?.content ?? "{}";
              let parsed: { do?: unknown; dont?: unknown } = {};
              try {
                parsed = JSON.parse(raw);
              } catch {
                // Model occasionally wraps in code fences; strip and retry.
                const stripped = String(raw).replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
                try { parsed = JSON.parse(stripped); } catch { /* ignore */ }
              }
              const clean = (arr: unknown): string[] =>
                Array.isArray(arr)
                  ? arr
                      .map((x) => (typeof x === "string" ? x.trim() : ""))
                      .filter((s) => s.length > 0 && s.length <= 200)
                      .slice(0, 8)
                  : [];
              const dos = clean(parsed.do);
              const donts = clean(parsed.dont);
              const total = dos.length + donts.length;
              if (total > 0) {
                const doBlock = dos.length
                  ? `DO (apply to every variant):\n${dos.map((r) => `  ✓ ${r}`).join("\n")}`
                  : "";
                const dontBlock = donts.length
                  ? `DON'T (hard prohibitions, no exceptions):\n${donts.map((r) => `  ✗ ${r}`).join("\n")}`
                  : "";
                const rulesBlock = [doBlock, dontBlock].filter(Boolean).join("\n\n");
                feedbackText =
                  `\nCREATIVE CONSTRAINTS FROM TEAM FEEDBACK (highest priority — override generic instincts, obey verbatim):\n${rulesBlock}\n` +
                  feedbackText;
                contextSummary.feedback_rules_count = total;
                console.log(`[generate-ad-copy] Distilled ${dos.length} DO / ${donts.length} DON'T rules from feedback`);
              } else {
                // Fallback: distillation produced no usable rules, so omit the
                // CREATIVE CONSTRAINTS block cleanly rather than leaving an empty header.
                contextSummary.feedback_rules_count = 0;
                console.log("[generate-ad-copy] No usable rules distilled; omitting CREATIVE CONSTRAINTS block");
              }
            } else {
              contextSummary.feedback_rules_count = 0;
              console.warn(`[generate-ad-copy] feedback distillation failed: ${distillRes.status}`);
            }
          } catch (distillErr) {
            contextSummary.feedback_rules_count = 0;
            console.error("[generate-ad-copy] feedback distillation error:", distillErr);
          }
        }

      }
    } catch (fbErr) {
      console.error("[generate-ad-copy] feedback lookup error:", fbErr);
    }

    const terRules = territoryRules[territory] || territoryRules["UK"];
    const platRules = platformConstraints[adFormat];
    const allRules = [...terRules, ...platRules];
    contextSummary.territory_rules_count = terRules.length;
    contextSummary.platform_rules_count = platRules.length;

    const territoryRulesText = terRules.map(r => `- ${r.name}: ${r.check}`).join("\n");
    const platformRulesText = platRules.map(r => `- ${r.name}: ${r.check}`).join("\n");
    const prohibitedText = prohibitedClaims.map(p => `- ${p.name}: ${p.check}`).join("\n");

    const systemPrompt = `You are an expert iGaming marketing compliance assistant. Generate compliant advertising copy for gambling/betting products.

TERRITORY REQUIREMENTS FOR ${territoryName || territory}:
${territoryRulesText}

PLATFORM CONSTRAINTS:
${platformRulesText}

PROHIBITED CLAIMS (MUST NEVER INCLUDE):
${prohibitedText}
${kbPoliciesText}${insightsText}${brandText}${brandSamplesText}${feedbackText}
${getFormatPrompt(adFormat)}

IMPORTANT COMPLIANCE GUIDELINES:
1. NEVER claim or imply guaranteed winnings or profits
2. ALWAYS include age restriction prominently
3. ALWAYS include responsible gambling messaging
4. Use soft language like "discover", "explore", "experience" instead of promises
5. Include T&C references
6. Reference gambling help resources appropriate to the territory
7. Be culturally appropriate for the target market
${kbPoliciesText ? "8. STRICTLY follow all organization-specific policy restrictions listed above" : ""}

TEMPLATE FIDELITY REQUIREMENTS:
- Treat the product details as the primary creative template and source of truth
- Reuse specific product attributes, features, mechanics, and differentiators from the product details
- Do NOT replace the product context with generic casino copy
- Each variant should keep the same core offer while changing angle, hook, and wording
${translateToEnglish ? `\nENGLISH TRANSLATION REQUIREMENT:\nFor EVERY variant, include an "english_translation" object that contains an English translation of ALL text fields in that variant. This is for internal review purposes. Keep the same field structure as the original variant.` : ""}

You must respond with a valid JSON object containing an array of EXACTLY 3 ad variants.
Each variant must have the format-specific fields above PLUS:
- "checks": array of compliance check results, each with { "id": string, "name": string, "passed": boolean, "reason": string }
- "analysis": brief explanation of compliance status (1-2 sentences)
${translateToEnglish ? '- "english_translation": object with English translations of all text fields' : ""}

Example structure:
{
  "variants": [
    {
      // format-specific fields here...
      "checks": [
        { "id": "age_warning", "name": "18+ Age Warning", "passed": true, "reason": "Includes '18+' in headline" },
        { "id": "headline_length", "name": "Headline Length", "passed": true, "reason": "All headlines under 30 chars" }
      ],
      "analysis": "This ad meets all compliance requirements for UK market..."${translateToEnglish ? ',\n      "english_translation": { /* English translations of all text fields */ }' : ""}
    }
  ]
}`;

    const goalGuidance: Record<string, string> = {
      conversion: "Optimize for CONVERSIONS: Use strong, direct CTAs (e.g. 'Sign Up Now', 'Claim Your Bonus'). Emphasize urgency, value propositions, and clear next steps. Focus on driving immediate action.",
      reach: "Optimize for REACH/AWARENESS: Use memorable, broad-appeal messaging. Focus on brand recognition, catchy hooks, and shareability. Tone should be inviting and curiosity-driven rather than hard-sell.",
      link_clicks: "Optimize for LINK CLICKS: Use curiosity gaps, teasers, and compelling reasons to click. Headlines should be intriguing. Include clear value propositions that make the user want to learn more.",
      views: "Optimize for VIEWS/IMPRESSIONS: Create visually descriptive, attention-grabbing copy. Lead with the most interesting hook. Prioritize stopping power and engagement over direct conversion.",
      app_installs: "Optimize for APP INSTALLS: Highlight app-specific benefits (mobile experience, exclusive features, ease of use). Use CTAs like 'Download Now', 'Get the App'. Emphasize convenience and mobile-first advantages.",
      reactivation: "Optimize for REACTIVATION: Target lapsed or inactive users. Use personalised, warm 'we miss you' messaging with exclusive comeback incentives (e.g. 'Welcome Back Bonus', 'Your Seat Is Waiting'). Create urgency with time-limited offers. Acknowledge the user's history and emphasize what's new or improved since they left. Avoid aggressive sales tactics — focus on rekindling interest and making return feel easy and rewarding.",
    };

    const goalText = goal ? goalGuidance[goal] || "" : "";

    // --- Creative diversity seeds to prevent repetitive outputs ---
    let diversitySeed: string;
    if (creativity === 0) {
      diversitySeed = `
CREATIVE DIRECTION (follow these for this batch):
- Tone: neutral, informative, and factual. Avoid hype, hyperbole, emotional appeals, or persuasive sales language.
- Each variant should present the same core information with slight variations in phrasing and structure.
- Do NOT use urgency, scarcity, FOMO, or promotional gimmicks.
- Keep language straightforward, clear, and compliant. Focus on conveying the offer accurately.`;
    } else {
      const creativeAngles = [
        "curiosity & intrigue", "social proof & FOMO", "benefit-led value proposition",
        "emotional storytelling", "humor & wit", "urgency & scarcity",
        "aspirational lifestyle", "problem-solution framing", "contrast & comparison",
        "question-led hook", "bold statement opener", "data & stats hook",
        "sensory language", "exclusivity appeal", "community & belonging",
        "insider secret reveal", "cinematic scene-setter", "myth-busting reframe",
        "cultural moment tie-in", "underdog narrative", "ritual & routine hook",
        "before/after transformation", "second-person direct challenge", "metaphor-led hook",
      ];
      const toneModifiers = [
        "confident and punchy", "warm and conversational", "edgy and bold",
        "sleek and premium", "playful and energetic", "direct and no-nonsense",
        "sophisticated and refined", "casual and friendly", "dramatic and exciting",
        "cheeky and irreverent", "cinematic and immersive", "sharp and witty",
      ];
      const structureHints = [
        "lead with the strongest benefit", "open with a provocative question",
        "start with a relatable scenario", "begin with a surprising stat or fact",
        "use a power word in the first 3 words", "open with a direct address to the reader",
        "open on a vivid sensory image", "start mid-scene like a movie opener",
        "lead with a contrarian claim", "start with a short, punchy fragment",
      ];
      // Pick random seeds for this generation
      const shuffled = <T,>(arr: T[]): T[] => arr.sort(() => Math.random() - 0.5);
      const pickedAngles = shuffled([...creativeAngles]).slice(0, 3);
      const pickedTone = toneModifiers[Math.floor(Math.random() * toneModifiers.length)];
      const pickedStructure = structureHints[Math.floor(Math.random() * structureHints.length)];
      const runSeed = Math.random().toString(36).slice(2, 10);

      diversitySeed = `
CREATIVE DIRECTION (follow these for this batch — batch seed ${runSeed}):
- Each of the 3 variants MUST use a DIFFERENT creative angle from these: ${pickedAngles.map((a, i) => `Variant ${i+1}: "${a}"`).join(", ")}
- Overall tone: ${pickedTone}${brandSamplesText ? " — but stay recognisably on-brand vs. the tone-of-voice samples above" : ""}
- Structure hint: ${pickedStructure}
- Freshness rule: no two variants may share the same opening word, hook shape, or CTA verb.
- Vocabulary rule: avoid clichés ("your journey", "level up", "the ultimate", "unlock", "unleash") unless they appear in the brand samples.
- IMPORTANT: Do NOT reuse headlines, hooks, or CTA phrasing from previous generations. Be genuinely creative and original with every word choice.`;
    }

    const userPrompt = mode === "manual"
      ? `A marketer has manually written the following ad copy. You must EVALUATE it — do NOT rewrite, do NOT improve, do NOT change wording, spelling, punctuation, casing, order, or field values in any way.

Territory: ${territoryName} (${territory})
Ad Format: ${adFormat}
${channel ? `Distribution Channel: ${channel}` : ""}
Product context (for reviewer understanding only, not for editing the copy):
${normalizedProductDetails}

MANUALLY WRITTEN VARIANT (verbatim JSON — return the SAME field values):
${JSON.stringify(manualVariant, null, 2)}

Return EXACTLY 1 variant in the "variants" array. The variant MUST:
- Copy every field from the manually written variant above BYTE-FOR-BYTE (same strings, same array order, same casing).
- Add a "checks" array evaluating EVERY rule (territory + platform + prohibited claims) against the manually written text, each { id, name, passed, reason }.
- Add an "analysis" field (1-2 sentences) describing compliance status.
${translateToEnglish ? '- Add an "english_translation" object with English translations of all text fields.' : ""}
Do NOT invent alternative wording. Do NOT produce additional variants.`
      : `Generate EXACTLY 3 compliant ad copy variants for:
Territory: ${territoryName} (${territory})
Product details template (must be reflected in outputs):
${normalizedProductDetails}
Ad Format: ${adFormat}
${channel ? `Distribution Channel: ${channel}` : ""}
${goalText ? `\nCAMPAIGN GOAL:\n${goalText}` : ""}
${diversitySeed}

Template strictness: keep the same offer and product positioning from the product details; vary only the creative angle and phrasing.
Check EVERY rule (territory + platform + prohibited claims) and include results in the checks array.
Be precise with character counts - verify each field meets its limit.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature,
        top_p: topP,
        presence_penalty: presencePenalty,
        frequency_penalty: frequencyPenalty,
        max_tokens: 4000,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add credits to continue." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error("No content in AI response");
    }

    let parsed;
    try {
      parsed = extractJsonFromAiResponse(content);
    } catch (parseError) {
      console.error("Failed to parse AI response:", content);
      throw new Error("Failed to parse AI response as JSON");
    }

    const AUTO_REJECT_THRESHOLD = 40;

    // Manual mode safety: if the AI returned no variants (bad JSON, refusal, etc.)
    // synthesize one from the marketer's input so deterministic checks still run.
    if (mode === "manual" && (!Array.isArray(parsed.variants) || parsed.variants.length === 0)) {
      parsed.variants = [{ checks: [], analysis: "" }];
    }

    // Process variants with format-specific validation
    const variants = parsed.variants.map((aiVariant: any, index: number) => {
      // In manual mode, force the AI's field values to be discarded and use the
      // marketer's original text verbatim (the AI is only allowed to add checks/analysis).
      const variant = mode === "manual"
        ? { ...manualVariant, checks: aiVariant.checks, analysis: aiVariant.analysis, english_translation: aiVariant.english_translation }
        : aiVariant;

      // Run additional validation checks
      const additionalChecks: Array<{ id: string; name: string; passed: boolean; reason: string }> = [];

      // Check prohibited claims in all text content
      const allText = getAllTextContent(variant, adFormat);
      for (const prohibited of prohibitedClaims) {
        const found = prohibited.pattern.test(allText);
        additionalChecks.push({
          id: prohibited.id,
          name: prohibited.name,
          passed: !found,
          reason: found ? `Found prohibited claim: "${allText.match(prohibited.pattern)?.[0]}"` : "No prohibited claims found",
        });
      }

      // Validate platform constraints
      const platformChecks = validatePlatformConstraints(variant, adFormat);
      additionalChecks.push(...platformChecks);

      // Merge AI checks with our validation
      const existingCheckIds = new Set((variant.checks || []).map((c: any) => c.id));
      const mergedChecks = [
        ...(variant.checks || []),
        ...additionalChecks.filter(c => !existingCheckIds.has(c.id)),
      ];

      const passedCount = mergedChecks.filter((c: any) => c.passed).length;
      const totalChecks = mergedChecks.length;
      const score = totalChecks > 0 ? Math.round((passedCount / totalChecks) * 100) : 0;
      
      const isAutoRejected = score < AUTO_REJECT_THRESHOLD;
      
      return {
        id: `${Date.now()}-${index}`,
        format: adFormat,
        ...extractFormatFields(variant, adFormat),
        ...(variant.english_translation ? { english_translation: variant.english_translation } : {}),
        score: Math.min(score, 100),
        analysis: isAutoRejected 
          ? `AUTO-REJECTED: Score (${score}%) below ${AUTO_REJECT_THRESHOLD}% threshold. ${variant.analysis || ""}`
          : variant.analysis || "Compliance analysis not available",
        checks: mergedChecks,
        isAutoRejected,
      };
    });

    variants.sort((a: any, b: any) => b.score - a.score);

    const autoRejectedCount = variants.filter((v: any) => v.isAutoRejected).length;
    if (autoRejectedCount > 0) {
      console.log(`Auto-rejected ${autoRejectedCount} variant(s) due to score below ${AUTO_REJECT_THRESHOLD}%`);
    }

    // Best-effort usage increment (one generation request = 1 unit, regardless of variant count)
    try {
      const monthKey = new Date().toISOString().slice(0, 7);
      const { data: existing } = await adminClient
        .from("usage_ai_generations")
        .select("id, count")
        .eq("organization_id", authResult.organizationId)
        .eq("month", monthKey)
        .maybeSingle();
      if (existing) {
        await adminClient
          .from("usage_ai_generations")
          .update({ count: (existing.count || 0) + 1, updated_at: new Date().toISOString() })
          .eq("id", existing.id);
      } else {
        await adminClient
          .from("usage_ai_generations")
          .insert({ organization_id: authResult.organizationId, month: monthKey, count: 1 });
      }
    } catch (usageErr) {
      console.error("[generate-ad-copy] usage increment error:", usageErr);
    }

    return new Response(
      JSON.stringify({
        variants,
        territory,
        adFormat,
        rules: allRules.map(r => ({ id: r.id, name: r.name, category: r.category })),
        autoRejectThreshold: AUTO_REJECT_THRESHOLD,
        context_summary: contextSummary,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("[generate-ad-copy] Error:", error);
    return new Response(
      JSON.stringify({ error: "Failed to generate ad copy. Please try again." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

// Helper to extract all text content for prohibited claims check
export function getAllTextContent(variant: any, format: AdFormat): string {
  switch (format) {
    case "google_ads_search_rsa":
      return [...(variant.headlines || []), ...(variant.descriptions || [])].join(" ");
    case "meta_feed": {
      const pts = Array.isArray(variant.primary_texts) ? variant.primary_texts : (variant.primary_text ? [variant.primary_text] : []);
      const hls = Array.isArray(variant.headlines) ? variant.headlines : (variant.headline ? [variant.headline] : []);
      return [...pts, ...hls, variant.description].filter(Boolean).join(" ");
    }
    case "x_post":
      return variant.post_text || "";
    case "promo_email":
      return [
        variant.subject, variant.preheader, variant.headline, variant.body,
        ...(variant.bullets || []), variant.cta_text, variant.footer_compliance_line,
        variant.secondary_cta_text,
      ].filter(Boolean).join(" ");
    case "push_notification":
      return [variant.title, variant.body].filter(Boolean).join(" ");
    case "sms":
      return [variant.message, variant.opt_out_text].filter(Boolean).join(" ");
    case "dsp_display":
      return [variant.title, variant.description, variant.advertiser_name, variant.cta_text].filter(Boolean).join(" ");
    default:
      return "";
  }
}

// Extract format-specific fields from variant
export function extractFormatFields(variant: any, format: AdFormat): Record<string, any> {
  switch (format) {
    case "google_ads_search_rsa":
      return {
        headlines: variant.headlines || [],
        descriptions: variant.descriptions || [],
      };
    case "meta_feed":
      return {
        primary_texts: Array.isArray(variant.primary_texts) ? variant.primary_texts : (variant.primary_text ? [variant.primary_text] : []),
        headlines: Array.isArray(variant.headlines) ? variant.headlines : (variant.headline ? [variant.headline] : []),
        description: variant.description || "",
      };
    case "x_post":
      return {
        post_text: variant.post_text || "",
      };
    case "promo_email":
      return {
        subject: variant.subject || "",
        preheader: variant.preheader || "",
        headline: variant.headline || "",
        body: variant.body || "",
        bullets: variant.bullets || [],
        cta_text: variant.cta_text || "",
        cta_url_placeholder: variant.cta_url_placeholder || "",
        footer_compliance_line: variant.footer_compliance_line || "",
        secondary_cta_text: variant.secondary_cta_text || undefined,
        secondary_cta_url_placeholder: variant.secondary_cta_url_placeholder || undefined,
      };
    case "push_notification":
      return {
        title: variant.title || "",
        body: variant.body || "",
        cta_url_placeholder: variant.cta_url_placeholder || undefined,
      };
    case "sms":
      return {
        message: variant.message || "",
        opt_out_text: variant.opt_out_text || "",
      };
    case "dsp_display":
      return {
        title: variant.title || "",
        description: variant.description || "",
        advertiser_name: variant.advertiser_name || undefined,
        cta_text: variant.cta_text || undefined,
        cta_url_placeholder: variant.cta_url_placeholder || undefined,
      };
    default:
      return {};
  }
}

// Validate platform-specific constraints
export function validatePlatformConstraints(variant: any, format: AdFormat): Array<{ id: string; name: string; passed: boolean; reason: string }> {
  const checks: Array<{ id: string; name: string; passed: boolean; reason: string }> = [];

  switch (format) {
    case "google_ads_search_rsa": {
      const headlines = variant.headlines || [];
      const descriptions = variant.descriptions || [];
      
      checks.push({
        id: "headline_count",
        name: "Headline Count (3-15)",
        passed: headlines.length >= 3 && headlines.length <= 15,
        reason: `Found ${headlines.length} headlines (need 3-15, 8+ recommended)`,
      });
      
      const longHeadlines = headlines.filter((h: string) => h.length > 30);
      checks.push({
        id: "headline_length",
        name: "Headline Length (≤30)",
        passed: longHeadlines.length === 0,
        reason: longHeadlines.length === 0 ? "All headlines ≤30 chars" : `${longHeadlines.length} headline(s) exceed 30 chars`,
      });
      
      checks.push({
        id: "description_count",
        name: "Description Count (2-4)",
        passed: descriptions.length >= 2 && descriptions.length <= 4,
        reason: `Found ${descriptions.length} descriptions (need 2-4, 4 recommended)`,
      });
      
      const longDescs = descriptions.filter((d: string) => d.length > 90);
      checks.push({
        id: "description_length",
        name: "Description Length (≤90)",
        passed: longDescs.length === 0,
        reason: longDescs.length === 0 ? "All descriptions ≤90 chars" : `${longDescs.length} description(s) exceed 90 chars`,
      });

      const businessName = variant.business_name || "";
      if (businessName) {
        checks.push({
          id: "business_name_length",
          name: "Business Name (≤25)",
          passed: businessName.length <= 25,
          reason: `Business name is ${businessName.length} chars (max 25)`,
        });
      }

      const path1 = variant.path1 || "";
      const path2 = variant.path2 || "";
      if (path1 || path2) {
        const longPaths = [path1, path2].filter((p: string) => p && p.length > 15);
        checks.push({
          id: "path_length",
          name: "Display Path (≤15 each)",
          passed: longPaths.length === 0,
          reason: longPaths.length === 0 ? "All paths ≤15 chars" : `${longPaths.length} path(s) exceed 15 chars`,
        });
      }
      break;
    }
    
    case "meta_feed": {
      const primaryTexts: string[] = Array.isArray(variant.primary_texts)
        ? variant.primary_texts
        : (variant.primary_text ? [variant.primary_text] : []);
      const headlines: string[] = Array.isArray(variant.headlines)
        ? variant.headlines
        : (variant.headline ? [variant.headline] : []);
      const description = variant.description || "";

      checks.push({
        id: "primary_texts_count",
        name: "Primary Texts (1-5)",
        passed: primaryTexts.length >= 1 && primaryTexts.length <= 5,
        reason: `Found ${primaryTexts.length} primary text(s) (need 1-5, 5 recommended)`,
      });

      const longPrimary = primaryTexts.filter((t: string) => t.length > 500);
      checks.push({
        id: "primary_text_length",
        name: "Primary Text (≤500)",
        passed: longPrimary.length === 0,
        reason: longPrimary.length === 0 ? "All primary texts ≤500 chars" : `${longPrimary.length} primary text(s) exceed 500 chars`,
      });

      checks.push({
        id: "headlines_count",
        name: "Headlines (1-5)",
        passed: headlines.length >= 1 && headlines.length <= 5,
        reason: `Found ${headlines.length} headline(s) (need 1-5, 5 recommended)`,
      });

      const longHeadlines = headlines.filter((h: string) => h.length > 40);
      checks.push({
        id: "headline_length",
        name: "Headline (≤40)",
        passed: longHeadlines.length === 0,
        reason: longHeadlines.length === 0 ? "All headlines ≤40 chars" : `${longHeadlines.length} headline(s) exceed 40 chars`,
      });

      if (description) {
        checks.push({
          id: "description_length",
          name: "Description (≤30)",
          passed: description.length <= 30,
          reason: `Description is ${description.length} chars (max 30)`,
        });
      }
      break;
    }
    
    case "x_post": {
      const postText = variant.post_text || "";
      checks.push({
        id: "post_length",
        name: "Post Length (≤280)",
        passed: postText.length <= 280,
        reason: `Post is ${postText.length} chars (max 280)`,
      });
      break;
    }

    case "promo_email": {
      const subject = variant.subject || "";
      const preheader = variant.preheader || "";
      const headline = variant.headline || "";
      const body = variant.body || "";
      const bullets = variant.bullets || [];
      const ctaText = variant.cta_text || "";
      const footer = variant.footer_compliance_line || "";

      checks.push({
        id: "subject_length", name: "Subject (≤50)",
        passed: subject.length <= 50,
        reason: `Subject is ${subject.length} chars (max 50)`,
      });
      checks.push({
        id: "preheader_length", name: "Preheader (≤90)",
        passed: preheader.length <= 90,
        reason: `Preheader is ${preheader.length} chars (max 90)`,
      });
      checks.push({
        id: "headline_length", name: "Headline (≤45)",
        passed: headline.length <= 45,
        reason: `Headline is ${headline.length} chars (max 45)`,
      });
      const wordCount = body.trim().split(/\s+/).filter(Boolean).length;
      checks.push({
        id: "body_word_count", name: "Body (80-180 words)",
        passed: wordCount >= 80 && wordCount <= 180,
        reason: `Body is ${wordCount} words (need 80-180)`,
      });
      if (bullets.length > 0) {
        checks.push({
          id: "bullets_count", name: "Bullets (3-5)",
          passed: bullets.length >= 3 && bullets.length <= 5,
          reason: `Found ${bullets.length} bullets (need 3-5)`,
        });
      }
      const ctaWords = ctaText.trim().split(/\s+/).filter(Boolean).length;
      checks.push({
        id: "cta_text_length", name: "CTA (2-5 words)",
        passed: ctaWords >= 2 && ctaWords <= 5,
        reason: `CTA is ${ctaWords} words (need 2-5)`,
      });
      checks.push({
        id: "footer_compliance", name: "Compliance Footer",
        passed: footer.length > 0,
        reason: footer.length > 0 ? "Compliance footer present" : "Missing compliance footer",
      });
      break;
    }

    case "push_notification": {
      const title = variant.title || "";
      const body = variant.body || "";
      checks.push({
        id: "title_length", name: "Title (≤50)",
        passed: title.length <= 50,
        reason: `Title is ${title.length} chars (max 50)`,
      });
      checks.push({
        id: "body_length", name: "Body (≤178)",
        passed: body.length <= 178,
        reason: `Body is ${body.length} chars (max 178, iOS 16+ expanded standard)`,
      });
      break;
    }

    case "sms": {
      const message = variant.message || "";
      const optOut = variant.opt_out_text || "";
      checks.push({
        id: "message_length", name: "Message (≤160)",
        passed: message.length <= 160,
        reason: `Message is ${message.length} chars (max 160)`,
      });
      checks.push({
        id: "opt_out", name: "Opt-out Text",
        passed: optOut.length > 0,
        reason: optOut.length > 0 ? "Opt-out text present" : "Missing opt-out text",
      });
      break;
    }

    case "dsp_display": {
      const title = variant.title || "";
      const description = variant.description || "";
      const advertiser = variant.advertiser_name || "";
      const cta = variant.cta_text || "";
      checks.push({
        id: "title_length", name: "Title (≤30)",
        passed: title.length > 0 && title.length <= 30,
        reason: `Title is ${title.length} chars (max 30)`,
      });
      checks.push({
        id: "description_length", name: "Description (≤90)",
        passed: description.length > 0 && description.length <= 90,
        reason: `Description is ${description.length} chars (max 90)`,
      });
      if (advertiser) {
        checks.push({
          id: "advertiser_name_length", name: "Advertiser Name (≤25)",
          passed: advertiser.length <= 25,
          reason: `Advertiser name is ${advertiser.length} chars (max 25)`,
        });
      }
      if (cta) {
        checks.push({
          id: "cta_text_length", name: "CTA (≤15)",
          passed: cta.length <= 15,
          reason: `CTA is ${cta.length} chars (max 15)`,
        });
      }
      break;
    }
  }

  return checks;
}

function extractJsonFromAiResponse(responseText: string): any {
  let cleaned = responseText
    .replace(/```json\s*/gi, "")
    .replace(/```\s*/g, "")
    .trim();

  const jsonStart = cleaned.search(/[\{\[]/);
  if (jsonStart === -1) {
    throw new Error("No JSON start found in response");
  }

  cleaned = cleaned.slice(jsonStart);

  const objectEnd = cleaned.lastIndexOf("}");
  const arrayEnd = cleaned.lastIndexOf("]");
  const end = Math.max(objectEnd, arrayEnd);

  if (end === -1) {
    throw new Error("No JSON end found in response");
  }

  cleaned = cleaned.slice(0, end + 1);

  try {
    return JSON.parse(cleaned);
  } catch {
    const repaired = cleaned
      .replace(/,\s*}/g, "}")
      .replace(/,\s*]/g, "]")
      .replace(/[\x00-\x1F\x7F]/g, "");

    return JSON.parse(repaired);
  }
}
