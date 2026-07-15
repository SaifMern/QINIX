import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Sparkles, Send, Loader2, RefreshCw, Languages, CheckCircle2, Circle, PencilLine } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ManualAdInput, manualVariantIsComplete, type ManualVariant } from "@/components/dashboard/ad-generator/ManualAdInput";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import type { Json } from "@/integrations/supabase/types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import AppSidebar from "@/components/dashboard/AppSidebar";
import { SubscriptionLockBanner } from "@/components/dashboard/SubscriptionLockBanner";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentOrganizationId } from "@/lib/currentOrganization";
import { ToastAction } from "@/components/ui/toast";
import { useNavigate } from "react-router-dom";
import { AD_FORMATS, type AdFormatId } from "@/constants/adFormats";
import { AdFormatOutput, type FormattedAdVariant } from "@/components/dashboard/ad-generator/AdFormatOutput";
import { SignInResumeDialog } from "@/components/auth/SignInResumeDialog";
import { useUsageLimits } from "@/hooks/useUsageLimits";
import { useOrgTerritories } from "@/hooks/useOrgTerritories";
import { VariantVersionHistoryDialog } from "@/components/dashboard/ad-generator/VariantVersionHistoryDialog";
import { saveVariantVersion } from "@/hooks/useVariantVersions";

export type CampaignGoal = "conversion" | "reach" | "link_clicks" | "views" | "app_installs" | "reactivation";

const CAMPAIGN_GOALS: { id: CampaignGoal; label: string; description: string }[] = [
  { id: "conversion", label: "Conversions", description: "Drive sign-ups, deposits, or purchases" },
  { id: "reach", label: "Reach / Awareness", description: "Maximise brand visibility and impressions" },
  { id: "reactivation", label: "Reactivation", description: "Win back lapsed or inactive users with personalised incentives" },
  { id: "link_clicks", label: "Link Clicks", description: "Get users to click through to your site" },
  { id: "views", label: "Views", description: "Optimise for video or content views" },
  { id: "app_installs", label: "App Installs", description: "Drive mobile app downloads" },
];

const AdGenerator = () => {
  const { toast } = useToast();
  const { canGenerate } = useUsageLimits();
  const { territories } = useOrgTerritories();
  const navigate = useNavigate();
  const [territory, setTerritory] = useState<string>("");
  const [adFormat, setAdFormat] = useState<AdFormatId | "">("");
  const [goal, setGoal] = useState<CampaignGoal | "">("");
  const [productDetails, setProductDetails] = useState<string>("");
  const [creativity, setCreativity] = useState<number>(50);
  const [isGenerating, setIsGenerating] = useState(false);
  const [regeneratingVariantId, setRegeneratingVariantId] = useState<string | null>(null);
  const [submittingVariantId, setSubmittingVariantId] = useState<string | null>(null);
  const [translatingVariantId, setTranslatingVariantId] = useState<string | null>(null);
  const [variants, setVariants] = useState<FormattedAdVariant[]>([]);
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  const [translateToEnglish, setTranslateToEnglish] = useState(false);
  const [mode, setMode] = useState<"ai" | "manual">("ai");
  const [manualVariant, setManualVariant] = useState<ManualVariant>({});
  const [contextSummary, setContextSummary] = useState<{
    brand_profile_applied: boolean;
    brand_name: string | null;
    kb_policies_count: number;
    insights_count: number;
    brand_samples_count: number;
    territory_rules_count: number;
    platform_rules_count: number;
    temperature: number;
    top_p: number;
    presence_penalty: number;
    frequency_penalty: number;
    creativity: number;
    model: string;
  } | null>(null);
  const [signInPrompt, setSignInPrompt] = useState<null | { replaceVariantId?: string; customCreativity?: number }>(null);
  const [historyVariant, setHistoryVariant] = useState<FormattedAdVariant | null>(null);

  useEffect(() => {
    const fetchOrg = async () => {
      const orgId = await getCurrentOrganizationId();
      if (orgId) setOrganizationId(orgId);
    };

    fetchOrg();
  }, []);

  const handleGenerate = async (replaceVariantId?: string, customCreativity?: number) => {
    if (!territory || !adFormat || !productDetails.trim()) {
      toast({
        title: "Missing information",
        description: "Please select a territory, ad format, and enter product details.",
        variant: "destructive",
      });
      return;
    }

    if (mode === "manual" && !manualVariantIsComplete(adFormat as AdFormatId, manualVariant)) {
      toast({
        title: "Manual ad incomplete",
        description: "Please fill in every required field for this ad format before running checks.",
        variant: "destructive",
      });
      return;
    }

    // Check AI generation limit before proceeding (manual mode still uses AI for compliance checks)
    if (!canGenerate()) return;

    if (replaceVariantId) {
      setRegeneratingVariantId(replaceVariantId);
    } else {
      setIsGenerating(true);
      setVariants([]);
      setContextSummary(null);
    }

    try {
      const selectedTerritory = territories.find(t => t.id === territory);

      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        // Signed out — stash the request and prompt for re-auth. handleGenerate
        // will be re-invoked from onResume with the same arguments.
        setSignInPrompt({ replaceVariantId, customCreativity });
        setIsGenerating(false);
        setRegeneratingVariantId(null);
        toast({
          title: "Sign in to continue",
          description: "Your session expired. We saved your request and will retry it after you sign in.",
        });
        return;
      }

      const effectiveCreativity = customCreativity ?? creativity;
      
      // Use supabase.functions.invoke for better error handling
      // Manual mode reuses the same edge function so all checks run identically.
      const isManual = mode === "manual" && !replaceVariantId;
      const { data, error: invokeError } = await supabase.functions.invoke("generate-ad-copy", {
        body: {
          territory: selectedTerritory?.code || territory,
          territoryName: selectedTerritory?.name || territory,
          productDetails,
          adFormat,
          creativity: effectiveCreativity,
          ...(goal ? { goal } : {}),
          ...(translateToEnglish ? { translateToEnglish: true } : {}),
          ...(isManual ? { mode: "manual", manualVariant } : {}),
        },
      });

      if (invokeError) {
        console.error("Invoke error:", invokeError);
        // Try to extract the human-readable error from the response data first
        const serverMessage = typeof data === "object" && data?.error ? data.error : null;
        const serverCode = typeof data === "object" && data?.code ? data.code : null;
        const isQuota = serverCode === "ai_quota_exceeded" || invokeError.message?.includes("402");
        if (isQuota) {
          toast({
            title: "AI generation quota reached",
            description: serverMessage || "You've used all AI generations for this month.",
            variant: "destructive",
            action: (
              <ToastAction altText="Buy top-up" onClick={() => navigate("/dashboard/billing#addons")}>
                Buy top-up
              </ToastAction>
            ),
          });
          return;
        }
        if (serverMessage) {
          throw new Error(serverMessage);
        }
        // Fallback: map known status codes to friendly messages
        if (invokeError.message?.includes("401") || invokeError.message?.includes("Unauthorized")) {
          setSignInPrompt({ replaceVariantId, customCreativity });
          setIsGenerating(false);
          setRegeneratingVariantId(null);
          toast({
            title: "Sign in to continue",
            description: "Your session expired mid-request. Sign in and we'll retry automatically.",
          });
          return;
        }
        if (invokeError.message?.includes("429")) {
          throw new Error("You're sending requests too quickly. Please wait a moment and try again.");
        }
        if (invokeError.message?.includes("403")) {
          throw new Error("You don't have permission to perform this action. Please contact your organisation admin.");
        }
        if (invokeError.message?.includes("400")) {
          throw new Error("Some of the information provided is invalid. Please check your inputs and try again.");
        }
        throw new Error("Something went wrong while generating your ad copy. Please try again.");
      }

      if (!data?.variants) {
        throw new Error("Invalid response from server");
      }
      
      if (replaceVariantId) {
        const newVariant = data.variants[0];
        if (newVariant) {
          const existing = variants.find(v => v.id === replaceVariantId);
          const preservedKey = existing?.variant_key ?? crypto.randomUUID();
          const enriched = { ...newVariant, id: `${Date.now()}-recreated`, variant_key: preservedKey } as FormattedAdVariant;
          setVariants(prev => prev.map(v => (v.id === replaceVariantId ? enriched : v)));
          if (organizationId) {
            await saveVariantVersion({
              organizationId,
              variantKey: preservedKey,
              source: "ai_regenerate",
              adFormat,
              payload: { ...getFormatPayload(enriched), format: enriched.format, variant_key: preservedKey },
              score: enriched.score,
              analysis: enriched.analysis,
              checks: enriched.checks,
              note: `Recreated at creativity ${effectiveCreativity}`,
            });
          }
          toast({
            title: "Variant Recreated",
            description: "New ad variant generated successfully.",
          });
        }
      } else {
        const enriched = (data.variants as FormattedAdVariant[]).map((v) => ({
          ...v,
          variant_key: v.variant_key ?? crypto.randomUUID(),
        }));
        setVariants(enriched);
        if (data.context_summary) setContextSummary(data.context_summary);
        if (organizationId) {
          const source = mode === "manual" ? "manual_create" : "ai_initial";
          await Promise.all(enriched.map(v => saveVariantVersion({
            organizationId,
            variantKey: v.variant_key!,
            source,
            adFormat,
            payload: { ...getFormatPayload(v), format: v.format, variant_key: v.variant_key },
            score: v.score,
            analysis: v.analysis,
            checks: v.checks,
          })));
        }
        toast({
          title: "Generation Complete",
          description: `Generated ${enriched.length} ad variants ready for review.`,
        });
      }
    } catch (error) {
      console.error("Generation error:", error);
      const errorMessage = error instanceof Error ? error.message : "An error occurred";
      toast({
        title: "Generation Failed",
        description: errorMessage.includes("Failed to fetch") 
          ? "Network error. Please check your connection and try again."
          : errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
      setRegeneratingVariantId(null);
    }
  };

  const handleRecreate = (variantId: string) => {
    const recreateCreativity = Math.min(creativity + 20, 100);
    handleGenerate(variantId, recreateCreativity);
  };

  const handleSubmitForReview = async (variant: FormattedAdVariant) => {
    if (!organizationId) {
      toast({
        title: "No Organization",
        description: "You must be a member of an organization to submit for review.",
        variant: "destructive",
      });
      return;
    }

    const selectedTerritory = territories.find(t => t.id === territory);
    if (!selectedTerritory) {
      toast({
        title: "Territory Required",
        description: "Please select a territory before submitting.",
        variant: "destructive",
      });
      return;
    }

    setSubmittingVariantId(variant.id);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const riskLevel = variant.score >= 90 ? "low" : variant.score >= 70 ? "medium" : "high";
      const variantKey = variant.variant_key ?? crypto.randomUUID();

      const payload = {
        format: variant.format,
        channel: adFormat,
        variant_key: variantKey,
        ...getFormatPayload(variant),
        score: variant.score,
        analysis: variant.analysis,
        checks: variant.checks.map(c => ({ id: c.id, name: c.name, passed: c.passed, reason: c.reason })),
        territory: selectedTerritory.name,
        territoryCode: selectedTerritory.code,
        productDetails,
        ...(variant.english_translation && Object.keys(variant.english_translation).length > 0
          ? { english_translation: variant.english_translation }
          : {}),
      } as unknown as Json;

      const { data: inserted, error } = await supabase.from("review_queue").insert([{
        organization_id: organizationId,
        type: "ad_copy",
        created_by: user?.id,
        territory_id: selectedTerritory.id,
        risk_level: riskLevel,
        status: "new",
        payload_json: payload,
      }]).select("id").single();

      if (error) throw error;

      // Link the existing version history to the new review item so lifecycle stays connected.
      if (inserted?.id) {
        await saveVariantVersion({
          organizationId,
          variantKey,
          reviewItemId: inserted.id,
          source: "resubmit",
          adFormat,
          payload: { ...getFormatPayload(variant), format: variant.format, variant_key: variantKey },
          score: variant.score,
          analysis: variant.analysis,
          checks: variant.checks,
          note: "Submitted for review",
        });
      }

      toast({
        title: "Submitted for Review",
        description: "Your ad copy has been added to the Review Queue.",
      });

      setVariants(prev => prev.filter(v => v.id !== variant.id));
    } catch (error) {
      console.error("Submit error:", error);
      toast({
        title: "Submission Failed",
        description: error instanceof Error ? error.message : "An error occurred",
        variant: "destructive",
      });
    } finally {
      setSubmittingVariantId(null);
    }
  };

  const getFormatPayload = (variant: FormattedAdVariant) => {
    switch (variant.format) {
      case "google_ads_search_rsa":
        return {
          headlines: variant.headlines,
          descriptions: variant.descriptions,
          business_name: variant.business_name,
          path1: variant.path1,
          path2: variant.path2,
        };
      case "meta_feed":
        return { primary_texts: variant.primary_texts, headlines: variant.headlines, description: variant.description };
      case "x_post":
        return { post_text: variant.post_text };
      case "promo_email":
        return {
          subject: variant.subject, preheader: variant.preheader, headline: variant.headline,
          body: variant.body, bullets: variant.bullets, cta_text: variant.cta_text,
          cta_url_placeholder: variant.cta_url_placeholder, footer_compliance_line: variant.footer_compliance_line,
          secondary_cta_text: variant.secondary_cta_text, secondary_cta_url_placeholder: variant.secondary_cta_url_placeholder,
        };
      case "push_notification":
        return { title: variant.title, body: variant.body, cta_url_placeholder: variant.cta_url_placeholder };
      case "sms":
        return { message: variant.message, opt_out_text: variant.opt_out_text };
      case "dsp_display":
        return {
          title: variant.title, description: variant.description,
          advertiser_name: variant.advertiser_name, cta_text: variant.cta_text,
          cta_url_placeholder: variant.cta_url_placeholder,
        };
      default:
        return {};
    }
  };

  const getTranslatableFields = (variant: FormattedAdVariant): Record<string, unknown> => {
    switch (variant.format) {
      case "google_ads_search_rsa":
        return {
          headlines: variant.headlines,
          descriptions: variant.descriptions,
          business_name: variant.business_name,
          path1: variant.path1,
          path2: variant.path2,
        };
      case "meta_feed":
        return { primary_texts: variant.primary_texts, headlines: variant.headlines, description: variant.description };
      case "x_post":
        return { post_text: variant.post_text };
      case "promo_email":
        return {
          subject: variant.subject, preheader: variant.preheader, headline: variant.headline,
          body: variant.body, bullets: variant.bullets, cta_text: variant.cta_text,
          footer_compliance_line: variant.footer_compliance_line,
        };
      case "push_notification":
        return { title: variant.title, body: variant.body };
      case "sms":
        return { message: variant.message };
      case "dsp_display":
        return { title: variant.title, description: variant.description, cta_text: variant.cta_text };
      default:
        return {};
    }
  };

  const handleTranslateVariant = async (variant: FormattedAdVariant) => {
    setTranslatingVariantId(variant.id);
    try {
      const textFields = getTranslatableFields(variant);
      const selectedTerritory = territories.find(t => t.id === territory);

      const { data, error } = await supabase.functions.invoke("translate-ad-copy", {
        body: { textFields, sourceLanguage: selectedTerritory?.name },
      });

      if (error) {
        // Try to extract human-readable error from response data
        const serverMessage = typeof data === "object" && data?.error ? data.error : null;
        if (serverMessage) throw new Error(serverMessage);
        if (error.message?.includes("429")) throw new Error("You're sending requests too quickly. Please wait a moment and try again.");
        if (error.message?.includes("402")) throw new Error("Your AI generation credits have been used up. Please top up to continue.");
        throw new Error("Translation failed. Please try again.");
      }

      if (data?.translation) {
        setVariants(prev => prev.map(v =>
          v.id === variant.id ? { ...v, english_translation: data.translation } : v
        ));
        toast({ title: "Translation Complete", description: "English translation added to variant." });
      }
    } catch (error) {
      console.error("Translation error:", error);
      toast({
        title: "Translation Failed",
        description: error instanceof Error ? error.message : "An error occurred",
        variant: "destructive",
      });
    } finally {
      setTranslatingVariantId(null);
    }
  };

  const selectedFormat = AD_FORMATS.find(f => f.id === adFormat);

  return (
    <AppSidebar>
      <div className="p-6 max-w-7xl mx-auto">
        <SubscriptionLockBanner feature="Ad copy generation" className="mb-6" />
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="font-display text-2xl font-bold text-foreground">
            Ad Copy Generator
          </h1>
          <p className="text-muted-foreground mt-1">
            Draft marketing copy and submit candidates to your Compliance Team for review and approval.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input Form */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="border border-border">
              <CardContent className="p-6 space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="territory">Target Territory <span className="text-destructive">*</span></Label>
                  <Select value={territory} onValueChange={setTerritory}>
                    <SelectTrigger id="territory">
                      <SelectValue placeholder="Select territory" />
                    </SelectTrigger>
                    <SelectContent>
                      {territories.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.name} ({t.code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="adFormat">Ad Format <span className="text-destructive">*</span></Label>
                  <Select value={adFormat} onValueChange={(v) => setAdFormat(v as AdFormatId)}>
                    <SelectTrigger id="adFormat">
                      <SelectValue placeholder="Select ad format" />
                    </SelectTrigger>
                    <SelectContent>
                      {AD_FORMATS.map((format) => (
                        <SelectItem key={format.id} value={format.id}>
                          {format.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {selectedFormat && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {selectedFormat.description}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="goal">Campaign Goal</Label>
                  <Select value={goal} onValueChange={(v) => setGoal(v as CampaignGoal)}>
                    <SelectTrigger id="goal">
                      <SelectValue placeholder="Select campaign goal (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      {CAMPAIGN_GOALS.map((g) => (
                        <SelectItem key={g.id} value={g.id}>
                          {g.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {goal && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {CAMPAIGN_GOALS.find(g => g.id === goal)?.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between rounded-lg border border-border p-3">
                  <div className="flex items-center gap-2">
                    <Languages className="w-4 h-4 text-muted-foreground" />
                    <Label htmlFor="translateToEnglish" className="cursor-pointer">
                      English Translation
                    </Label>
                  </div>
                  <Switch
                    id="translateToEnglish"
                    checked={translateToEnglish}
                    onCheckedChange={setTranslateToEnglish}
                  />
                </div>
                {translateToEnglish && (
                  <p className="text-xs text-muted-foreground -mt-4 ml-1">
                    Each variant will include an English translation for review purposes.
                  </p>
                )}

                <Tabs value={mode} onValueChange={(v) => setMode(v as "ai" | "manual")}>
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="ai">
                      <Sparkles className="w-4 h-4 mr-2" />
                      Generate with AI
                    </TabsTrigger>
                    <TabsTrigger value="manual">
                      <PencilLine className="w-4 h-4 mr-2" />
                      Write manually
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="ai" className="space-y-6 mt-6">
                    <div className="space-y-2">
                      <Label htmlFor="productDetails">Product Details <span className="text-destructive">*</span></Label>
                      <Textarea
                        id="productDetails"
                        placeholder="e.g., Betting Exchange - live in-play betting on football, tennis, horse racing. Competitive odds, cash out feature."
                        value={productDetails}
                        onChange={(e) => setProductDetails(e.target.value)}
                        className="min-h-[120px] resize-none"
                      />
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="creativity">Creativity</Label>
                        <span className="text-sm text-muted-foreground font-medium">
                          {creativity}%
                        </span>
                      </div>
                      <Slider
                        id="creativity"
                        value={[creativity]}
                        onValueChange={(value) => setCreativity(value[0])}
                        min={0}
                        max={100}
                        step={10}
                        className="w-full"
                      />
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Conservative</span>
                        <span>Creative</span>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="manual" className="space-y-6 mt-6">
                    <div className="space-y-2">
                      <Label htmlFor="productDetailsManual">Product context <span className="text-destructive">*</span></Label>
                      <Textarea
                        id="productDetailsManual"
                        placeholder="Short description of the product this ad promotes. Used by reviewers for context — your ad copy is NOT rewritten."
                        value={productDetails}
                        onChange={(e) => setProductDetails(e.target.value)}
                        className="min-h-[80px] resize-none"
                      />
                    </div>

                    {adFormat ? (
                      <ManualAdInput
                        format={adFormat as AdFormatId}
                        value={manualVariant}
                        onChange={setManualVariant}
                      />
                    ) : (
                      <p className="text-sm text-muted-foreground rounded-md border border-dashed border-border p-4">
                        Select an ad format above to see the manual editor.
                      </p>
                    )}

                    <p className="text-xs text-muted-foreground">
                      Your text will be checked against the same territory, platform, and Knowledge Base rules used for AI-generated ads. Nothing gets rewritten.
                    </p>
                  </TabsContent>
                </Tabs>

                <Button
                  onClick={() => handleGenerate()}
                  disabled={
                    isGenerating ||
                    !territory ||
                    !adFormat ||
                    !productDetails.trim() ||
                    (mode === "manual" && !manualVariantIsComplete(adFormat as AdFormatId, manualVariant))
                  }
                  className="w-full"
                  variant="default"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      {mode === "manual" ? "Running checks..." : "Generating..."}
                    </>
                  ) : mode === "manual" ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Run compliance checks
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      Generate Ad Copy
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          {/* Results */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="space-y-4"
          >
            {variants.length === 0 && !isGenerating && (
              <Card className="border border-dashed border-border">
                <CardContent className="p-6 text-center">
                  <Sparkles className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">
                    Generated ad variants will appear here. Fill in the form and click "Generate Ad Copy" to get started.
                  </p>
                </CardContent>
              </Card>
            )}

            {isGenerating && (
              <Card className="border border-border">
                <CardContent className="p-6 text-center">
                  <Loader2 className="w-8 h-8 text-primary mx-auto mb-3 animate-spin" />
                  <p className="text-sm text-muted-foreground">
                    Drafting format-specific variants and pulling the relevant Knowledge Base considerations for your reviewer...
                  </p>
                </CardContent>
              </Card>
            )}

            {contextSummary && variants.length > 0 && (
              <Card className="border border-border">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-foreground">
                      Context used for this generation
                    </h3>
                    <span className="text-xs text-muted-foreground font-mono">
                      T={contextSummary.temperature.toFixed(2)} · top_p={contextSummary.top_p.toFixed(2)} · pres={contextSummary.presence_penalty.toFixed(2)} · freq={contextSummary.frequency_penalty.toFixed(2)}
                    </span>
                  </div>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                    {[
                      {
                        label: contextSummary.brand_profile_applied
                          ? `Brand profile${contextSummary.brand_name ? `: ${contextSummary.brand_name}` : ""}`
                          : "Brand profile (not set / disabled)",
                        on: contextSummary.brand_profile_applied,
                      },
                      {
                        label: `Brand tone samples (${contextSummary.brand_samples_count})`,
                        on: contextSummary.brand_samples_count > 0,
                      },
                      {
                        label: `Knowledge Base policies (${contextSummary.kb_policies_count})`,
                        on: contextSummary.kb_policies_count > 0,
                      },
                      {
                        label: `Team compliance insights (${contextSummary.insights_count})`,
                        on: contextSummary.insights_count > 0,
                      },
                      {
                        label: `Territory rules (${contextSummary.territory_rules_count})`,
                        on: contextSummary.territory_rules_count > 0,
                      },
                      {
                        label: `Platform rules (${contextSummary.platform_rules_count})`,
                        on: contextSummary.platform_rules_count > 0,
                      },
                    ].map((row) => (
                      <li key={row.label} className="flex items-center gap-2">
                        {row.on ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
                        ) : (
                          <Circle className="w-3.5 h-3.5 text-muted-foreground/50 shrink-0" />
                        )}
                        <span className={row.on ? "text-foreground" : "text-muted-foreground"}>
                          {row.label}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {!contextSummary.brand_profile_applied && (
                    <p className="text-xs text-muted-foreground mt-3">
                      Tip: set up your Brand Hub and add tone-of-voice samples so every variant matches your brand's voice.
                    </p>
                  )}
                </CardContent>
              </Card>
            )}


            {variants.map((variant, index) => (
              <motion.div
                key={variant.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.15 }}
              >
                <Card className={`border ${variant.isAutoRejected ? "border-destructive/50" : "border-border"}`}>
                  <CardContent className="p-5">
                    <AdFormatOutput
                      variant={variant}
                      index={index}
                      onTranslate={handleTranslateVariant}
                      isTranslating={translatingVariantId === variant.id}
                      organizationId={organizationId}
                      creativity={creativity}
                      contextSummary={contextSummary}
                      onShowHistory={(v) => setHistoryVariant(v)}
                    />

                    <div className="pt-4 flex justify-end gap-2">
                      <Button
                        onClick={() => handleRecreate(variant.id)}
                        variant="outline"
                        size="sm"
                        disabled={regeneratingVariantId === variant.id || submittingVariantId === variant.id}
                      >
                        {regeneratingVariantId === variant.id ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Recreating...
                          </>
                        ) : (
                          <>
                            <RefreshCw className="w-4 h-4 mr-2" />
                            Recreate
                          </>
                        )}
                      </Button>
                      <Button
                        onClick={() => handleSubmitForReview(variant)}
                        variant="default"
                        size="sm"
                        disabled={submittingVariantId === variant.id || regeneratingVariantId === variant.id || variant.isAutoRejected}
                      >
                        {submittingVariantId === variant.id ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Submitting...
                          </>
                        ) : (
                          <>
                            <Send className="w-4 h-4 mr-2" />
                            Submit for Review
                          </>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>
      <SignInResumeDialog
        open={signInPrompt !== null}
        onOpenChange={(open) => { if (!open) setSignInPrompt(null); }}
        resumeLabel={signInPrompt?.replaceVariantId ? "your ad variant recreation" : "your ad copy generation"}
        pendingDetails={signInPrompt ? [
          { label: "Action", value: signInPrompt.replaceVariantId ? "Recreate variant" : "Generate ad copy" },
          ...(adFormat ? [{ label: "Format", value: adFormat }] : []),
          ...(territory ? [{ label: "Territory", value: territories.find(t => t.id === territory)?.name || territory }] : []),
          ...(typeof signInPrompt.customCreativity === "number"
            ? [{ label: "Creativity", value: `${signInPrompt.customCreativity}` }]
            : []),
        ] : undefined}
        onDiscard={() => {
          setSignInPrompt(null);
          setIsGenerating(false);
          setRegeneratingVariantId(null);
          toast({ title: "Discarded", description: "Your pending request was cleared." });
        }}
        onResume={async () => {
          const pending = signInPrompt;
          setSignInPrompt(null);
          if (pending) {
            await handleGenerate(pending.replaceVariantId, pending.customCreativity);
          }
        }}
      />

      <VariantVersionHistoryDialog
        open={!!historyVariant}
        onOpenChange={(o) => { if (!o) setHistoryVariant(null); }}
        variantKey={historyVariant?.variant_key ?? null}
        organizationId={organizationId}
        adFormat={adFormat || null}
        onRestore={async (payload) => {
          if (!historyVariant) return;
          setVariants(prev => prev.map(v => v.id === historyVariant.id
            ? ({ ...v, ...payload, id: v.id, variant_key: v.variant_key } as FormattedAdVariant)
            : v));
        }}
      />

    </AppSidebar>
  );
};

export default AdGenerator;
