import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, RotateCcw, Save, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

type SourceType = "default" | "html" | "pdf";

interface RuleRow {
  source_type: SourceType;
  min_content_length: number;
  min_link_count: number;
  min_word_count: number;
  min_semantic_density: number;
  enabled: boolean;
}

const DEFAULTS: Record<SourceType, RuleRow> = {
  default: { source_type: "default", min_content_length: 500, min_link_count: 3, min_word_count: 80, min_semantic_density: 0.55, enabled: true },
  html:    { source_type: "html",    min_content_length: 600, min_link_count: 3, min_word_count: 100, min_semantic_density: 0.55, enabled: true },
  pdf:     { source_type: "pdf",     min_content_length: 800, min_link_count: 0, min_word_count: 120, min_semantic_density: 0.50, enabled: true },
};

const TYPE_META: Record<SourceType, { label: string; description: string }> = {
  default: { label: "Default", description: "Used when a source type has no dedicated rule." },
  html:    { label: "HTML pages", description: "Regulator websites, news pages, guidance hubs." },
  pdf:     { label: "PDF documents", description: "Linked PDF policies, decisions, and circulars." },
};

interface Props {
  organizationId: string | null;
  canEdit: boolean;
}

export function FallbackRulesTab({ organizationId, canEdit }: Props) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<SourceType | null>(null);
  const [rules, setRules] = useState<Record<SourceType, RuleRow>>({ ...DEFAULTS });

  useEffect(() => {
    if (!organizationId) return;
    (async () => {
      setLoading(true);
      const { data } = await supabase
        .from("fetch_fallback_rules")
        .select("source_type, min_content_length, min_link_count, min_word_count, min_semantic_density, enabled")
        .eq("organization_id", organizationId);
      const next: Record<SourceType, RuleRow> = { ...DEFAULTS };
      (data || []).forEach((r: any) => {
        const k = r.source_type as SourceType;
        if (k in next) {
          next[k] = {
            source_type: k,
            min_content_length: r.min_content_length,
            min_link_count: r.min_link_count,
            min_word_count: r.min_word_count,
            min_semantic_density: Number(r.min_semantic_density ?? 0),
            enabled: r.enabled,
          };
        }
      });
      setRules(next);
      setLoading(false);
    })();
  }, [organizationId]);

  const update = (t: SourceType, patch: Partial<RuleRow>) => {
    setRules((prev) => ({ ...prev, [t]: { ...prev[t], ...patch } }));
  };

  const save = async (t: SourceType) => {
    if (!organizationId || !canEdit) return;
    setSaving(t);
    const row = rules[t];
    const { error } = await supabase
      .from("fetch_fallback_rules")
      .upsert(
        {
          organization_id: organizationId,
          source_type: t,
          min_content_length: row.min_content_length,
          min_link_count: row.min_link_count,
          min_word_count: row.min_word_count,
          min_semantic_density: row.min_semantic_density,
          enabled: row.enabled,
        },
        { onConflict: "organization_id,source_type" },
      );
    setSaving(null);
    if (error) {
      toast({ title: "Save failed", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Rule saved", description: `${TYPE_META[t].label} thresholds updated.` });
    }
  };

  const reset = (t: SourceType) => update(t, DEFAULTS[t]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground">
        <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading rules…
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            Crawler fallback rules
          </CardTitle>
          <CardDescription>
            Our own crawler runs first. Firecrawl is only used as a backup when a fetch falls below these thresholds.
            Tune them per source type to control when content is considered "too thin or inconclusive".
          </CardDescription>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {(Object.keys(TYPE_META) as SourceType[]).map((t) => {
          const row = rules[t];
          return (
            <Card key={t}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">{TYPE_META[t].label}</CardTitle>
                    <CardDescription className="text-xs mt-1">{TYPE_META[t].description}</CardDescription>
                  </div>
                  <Badge variant={row.enabled ? "default" : "secondary"}>
                    {row.enabled ? "Fallback on" : "Fallback off"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor={`enabled-${t}`} className="text-sm">Allow Firecrawl fallback</Label>
                  <Switch
                    id={`enabled-${t}`}
                    checked={row.enabled}
                    disabled={!canEdit}
                    onCheckedChange={(v) => update(t, { enabled: v })}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Min characters" hint="Total extracted text length">
                    <Input
                      type="number" min={0} disabled={!canEdit}
                      value={row.min_content_length}
                      onChange={(e) => update(t, { min_content_length: Math.max(0, parseInt(e.target.value || "0", 10)) })}
                    />
                  </Field>
                  <Field label="Min words" hint="Whitespace-separated tokens">
                    <Input
                      type="number" min={0} disabled={!canEdit}
                      value={row.min_word_count}
                      onChange={(e) => update(t, { min_word_count: Math.max(0, parseInt(e.target.value || "0", 10)) })}
                    />
                  </Field>
                  <Field label="Min links" hint="<a href> count in raw HTML">
                    <Input
                      type="number" min={0} disabled={!canEdit}
                      value={row.min_link_count}
                      onChange={(e) => update(t, { min_link_count: Math.max(0, parseInt(e.target.value || "0", 10)) })}
                    />
                  </Field>
                  <Field label="Min semantic density" hint="Letters ÷ chars (0–1)">
                    <Input
                      type="number" min={0} max={1} step={0.05} disabled={!canEdit}
                      value={row.min_semantic_density}
                      onChange={(e) => update(t, { min_semantic_density: Math.max(0, Math.min(1, parseFloat(e.target.value || "0"))) })}
                    />
                  </Field>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <Button size="sm" variant="ghost" onClick={() => reset(t)} disabled={!canEdit}>
                    <RotateCcw className="w-3.5 h-3.5 mr-1" /> Reset
                  </Button>
                  <Button size="sm" onClick={() => save(t)} disabled={!canEdit || saving === t}>
                    {saving === t ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Save className="w-3.5 h-3.5 mr-1" />}
                    Save
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {!canEdit && (
        <p className="text-xs text-muted-foreground">Only owners and admins can modify fallback rules.</p>
      )}
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      {children}
      <p className="text-[10px] text-muted-foreground">{hint}</p>
    </div>
  );
}
