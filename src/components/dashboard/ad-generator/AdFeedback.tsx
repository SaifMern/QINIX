import { useEffect, useState } from "react";
import { ThumbsUp, ThumbsDown, Loader2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import type { FormattedAdVariant } from "./AdFormatOutput";

interface AdFeedbackProps {
  variant: FormattedAdVariant;
  organizationId: string | null;
  creativity?: number;
  contextSummary?: Record<string, unknown> | null;
}

const DOWN_TAGS = [
  "Generic / cliché",
  "Off-brand tone",
  "Too repetitive",
  "Weak hook",
  "Compliance concern",
  "Not fresh",
];

const UP_TAGS = [
  "On-brand tone",
  "Fresh / original",
  "Strong hook",
  "Clear CTA",
  "Ready to ship",
];

/**
 * Extracts short snippets of a variant's headline & body for pattern learning
 * without persisting the entire ad payload twice.
 */
function extractSnippets(variant: FormattedAdVariant): { headline: string; body: string } {
  const v = variant as any;
  const headline =
    (Array.isArray(v.headlines) && v.headlines[0]) ||
    v.headline ||
    v.subject ||
    v.title ||
    v.post_text ||
    v.message ||
    "";
  const body =
    (Array.isArray(v.descriptions) && v.descriptions[0]) ||
    (Array.isArray(v.primary_texts) && v.primary_texts[0]) ||
    v.description ||
    v.body ||
    v.post_text ||
    v.message ||
    "";
  return {
    headline: String(headline).slice(0, 240),
    body: String(body).slice(0, 600),
  };
}

export const AdFeedback = ({ variant, organizationId, creativity, contextSummary }: AdFeedbackProps) => {
  const { toast } = useToast();
  const [rating, setRating] = useState<"up" | "down" | null>(null);
  const [saved, setSaved] = useState<"up" | "down" | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState(false);

  // Preload any existing feedback the current user gave to this variant.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: userRes } = await supabase.auth.getUser();
      const uid = userRes?.user?.id;
      if (!uid) return;
      const { data } = await supabase
        .from("ad_copy_feedback")
        .select("rating, reason, tags")
        .eq("user_id", uid)
        .eq("variant_local_id", variant.id)
        .maybeSingle();
      if (cancelled || !data) return;
      setSaved(data.rating as "up" | "down");
      setRating(data.rating as "up" | "down");
      setReason(data.reason ?? "");
      setTags(Array.isArray(data.tags) ? data.tags : []);
    })();
    return () => {
      cancelled = true;
    };
  }, [variant.id]);

  const toggleTag = (tag: string) => {
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const handleQuick = (r: "up" | "down") => {
    setRating(r);
    setExpanded(true);
  };

  const submit = async () => {
    if (!rating) return;
    if (!organizationId) {
      toast({ title: "No organization", description: "Feedback requires an active organization.", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const { data: userRes } = await supabase.auth.getUser();
      const uid = userRes?.user?.id;
      if (!uid) throw new Error("Not signed in");

      const snippets = extractSnippets(variant);
      const payload = {
        user_id: uid,
        organization_id: organizationId,
        variant_local_id: variant.id,
        format: variant.format,
        rating,
        reason: reason.trim() || null,
        tags,
        score: variant.score ?? null,
        creativity: creativity ?? null,
        temperature:
          (contextSummary && typeof (contextSummary as any).temperature === "number"
            ? ((contextSummary as any).temperature as number)
            : null),
        model:
          (contextSummary && typeof (contextSummary as any).model === "string"
            ? ((contextSummary as any).model as string)
            : null),
        headline_snippet: snippets.headline,
        body_snippet: snippets.body,
        payload_json: variant as unknown as Record<string, unknown>,
        context_summary: contextSummary ?? {},
      };

      const { error } = await supabase
        .from("ad_copy_feedback")
        .upsert([payload as any], { onConflict: "user_id,variant_local_id" });
      if (error) throw error;

      setSaved(rating);
      setExpanded(false);
      toast({
        title: rating === "up" ? "Thanks — marked as good" : "Thanks — marked for improvement",
        description: "The AI will use this to improve future generations for your brand.",
      });
    } catch (e: any) {
      console.error("[AdFeedback] save error", e);
      toast({ title: "Could not save feedback", description: e?.message ?? "Try again.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const tagOptions = rating === "up" ? UP_TAGS : rating === "down" ? DOWN_TAGS : [];

  return (
    <div className="pt-3 border-t border-border mt-2">
      <div className="flex items-center justify-between gap-3">
        <div className="text-xs text-muted-foreground">
          Help train the AI — was this variant on-brand and fresh?
        </div>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant={rating === "up" ? "default" : "ghost"}
            size="sm"
            className={cn("h-7 px-2", saved === "up" && !expanded && "bg-success/15 text-success hover:bg-success/20")}
            onClick={() => handleQuick("up")}
            aria-label="Thumbs up"
            aria-pressed={rating === "up"}
          >
            <ThumbsUp className="w-3.5 h-3.5" />
            {saved === "up" && !expanded && <Check className="w-3 h-3 ml-1" />}
          </Button>
          <Button
            type="button"
            variant={rating === "down" ? "default" : "ghost"}
            size="sm"
            className={cn(
              "h-7 px-2",
              saved === "down" && !expanded && "bg-destructive/15 text-destructive hover:bg-destructive/20",
            )}
            onClick={() => handleQuick("down")}
            aria-label="Thumbs down"
            aria-pressed={rating === "down"}
          >
            <ThumbsDown className="w-3.5 h-3.5" />
            {saved === "down" && !expanded && <Check className="w-3 h-3 ml-1" />}
          </Button>
        </div>
      </div>

      {expanded && rating && (
        <div className="mt-3 space-y-3 rounded-md border border-border bg-muted/30 p-3">
          <div>
            <p className="text-xs font-medium text-foreground mb-1.5">Quick tags (optional)</p>
            <div className="flex flex-wrap gap-1.5">
              {tagOptions.map((tag) => {
                const active = tags.includes(tag);
                return (
                  <Badge
                    key={tag}
                    variant={active ? "default" : "outline"}
                    className="cursor-pointer text-xs"
                    onClick={() => toggleTag(tag)}
                  >
                    {tag}
                  </Badge>
                );
              })}
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor={`reason-${variant.id}`} className="text-xs font-medium text-foreground">
                {rating === "up" ? "Why is this good? " : "Why isn't this good? "}
                <span className="text-muted-foreground font-normal">(optional — used to train the AI)</span>
              </label>
              <span className="text-[10px] text-muted-foreground">{reason.length}/1000</span>
            </div>
            <Textarea
              id={`reason-${variant.id}`}
              placeholder={
                rating === "up"
                  ? "e.g. The hook feels human and on-brand, CTA is direct without hype."
                  : "e.g. Opening feels generic. Uses forbidden word 'guaranteed'. Tone too aggressive."
              }
              value={reason}
              onChange={(e) => setReason(e.target.value.slice(0, 1000))}
              className="min-h-[80px] text-sm"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setExpanded(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="button" size="sm" onClick={submit} disabled={saving}>
              {saving ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : null}
              Save feedback
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
