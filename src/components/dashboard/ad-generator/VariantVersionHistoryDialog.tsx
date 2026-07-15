import { useMemo, useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { History, RotateCcw, Loader2, Sparkles, PencilLine, RefreshCw, Send, ArrowLeftRight } from "lucide-react";
import { format } from "date-fns";
import { useVariantVersions, saveVariantVersion, type VariantVersion, type VariantVersionSource } from "@/hooks/useVariantVersions";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  variantKey: string | null;
  organizationId: string | null;
  reviewItemId?: string | null;
  adFormat?: string | null;
  /** Called when the user restores a version. Receives the payload from that version.
   * Consumer is responsible for updating live state / DB (review_queue). This dialog
   * only writes the new "restore" history row. */
  onRestore: (payload: Record<string, any>, restoredFromVersionId: string) => Promise<void> | void;
}

const SOURCE_META: Record<VariantVersionSource, { label: string; icon: React.ElementType; tone: string }> = {
  ai_initial:    { label: "AI generated",     icon: Sparkles,    tone: "bg-primary/10 text-primary border-primary/20" },
  ai_regenerate: { label: "AI regenerated",   icon: RefreshCw,   tone: "bg-primary/10 text-primary border-primary/20" },
  manual_create: { label: "Manual create",    icon: PencilLine,  tone: "bg-accent/40 text-foreground border-border" },
  manual_edit:   { label: "Manual edit",      icon: PencilLine,  tone: "bg-warning/10 text-warning border-warning/20" },
  resubmit:      { label: "Resubmitted",      icon: Send,        tone: "bg-warning/10 text-warning border-warning/20" },
  restore:       { label: "Restored",         icon: RotateCcw,   tone: "bg-success/10 text-success border-success/20" },
};

function flattenPayload(payload: Record<string, any>): Array<{ key: string; value: string }> {
  const skip = new Set(["variant_key", "checks", "analysis", "score", "format", "channel", "english_translation"]);
  const out: Array<{ key: string; value: string }> = [];
  for (const [k, v] of Object.entries(payload ?? {})) {
    if (skip.has(k)) continue;
    if (v == null || v === "") continue;
    if (Array.isArray(v)) {
      v.forEach((item, i) => out.push({ key: `${k}[${i + 1}]`, value: String(item ?? "") }));
    } else if (typeof v === "object") {
      out.push({ key: k, value: JSON.stringify(v) });
    } else {
      out.push({ key: k, value: String(v) });
    }
  }
  return out;
}

function DiffRow({ label, left, right }: { label: string; left?: string; right?: string }) {
  const changed = (left ?? "") !== (right ?? "");
  return (
    <div className="grid grid-cols-[140px_1fr_1fr] gap-3 py-2 border-b border-border last:border-0">
      <div className="text-xs text-muted-foreground uppercase tracking-wider pt-1">{label}</div>
      <div className={`text-sm rounded px-2 py-1 whitespace-pre-wrap ${changed ? "bg-destructive/10 text-destructive-foreground/90" : "bg-muted/40"}`}>
        {left ?? <span className="text-muted-foreground italic">—</span>}
      </div>
      <div className={`text-sm rounded px-2 py-1 whitespace-pre-wrap ${changed ? "bg-success/10 text-success-foreground/90" : "bg-muted/40"}`}>
        {right ?? <span className="text-muted-foreground italic">—</span>}
      </div>
    </div>
  );
}

export const VariantVersionHistoryDialog = ({
  open, onOpenChange, variantKey, organizationId, reviewItemId, adFormat, onRestore,
}: Props) => {
  const { versions, loading, refetch } = useVariantVersions(open ? variantKey : null);
  const [selectedIds, setSelectedIds] = useState<[string | null, string | null]>([null, null]);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setSelectedIds([null, null]);
      return;
    }
    if (versions.length >= 2) setSelectedIds([versions[1].id, versions[0].id]);
    else if (versions.length === 1) setSelectedIds([versions[0].id, versions[0].id]);
  }, [open, versions]);

  const [leftId, rightId] = selectedIds;
  const left = versions.find((v) => v.id === leftId) || null;
  const right = versions.find((v) => v.id === rightId) || null;

  const rows = useMemo(() => {
    const leftMap = new Map(flattenPayload(left?.payload_json ?? {}).map((r) => [r.key, r.value]));
    const rightMap = new Map(flattenPayload(right?.payload_json ?? {}).map((r) => [r.key, r.value]));
    const keys = Array.from(new Set([...leftMap.keys(), ...rightMap.keys()]));
    return keys.map((k) => ({ key: k, left: leftMap.get(k), right: rightMap.get(k) }));
  }, [left, right]);

  const handleRestore = async (v: VariantVersion) => {
    if (!organizationId || !variantKey) return;
    setRestoringId(v.id);
    try {
      await onRestore(v.payload_json, v.id);
      await saveVariantVersion({
        organizationId,
        variantKey,
        source: "restore",
        payload: v.payload_json,
        reviewItemId: reviewItemId ?? null,
        adFormat: adFormat ?? v.ad_format ?? null,
        score: v.score,
        analysis: v.analysis,
        checks: v.checks_json,
        note: `Restored from v${v.version_number}`,
        restoredFromVersionId: v.id,
      });
      await refetch();
      toast.success(`Restored from v${v.version_number} as new version`);
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message || "Restore failed");
    } finally {
      setRestoringId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="w-5 h-5" />
            Version history
          </DialogTitle>
          <DialogDescription>
            Every AI generation, manual edit, and resubmit is recorded. Compare any two versions or restore a previous one.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading history…
          </div>
        ) : versions.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            No history yet. Versions are recorded as this variant is generated and edited.
          </div>
        ) : (
          <div className="grid grid-cols-[260px_1fr] gap-4 min-h-0 flex-1">
            <ScrollArea className="border rounded-md p-2 h-[520px]">
              <div className="space-y-1">
                {versions.map((v) => {
                  const meta = SOURCE_META[v.source];
                  const Icon = meta.icon;
                  const isLeft = leftId === v.id;
                  const isRight = rightId === v.id;
                  return (
                    <div
                      key={v.id}
                      className={`rounded-md border p-2 text-xs cursor-pointer transition-colors ${
                        isLeft || isRight ? "border-primary bg-primary/5" : "border-border hover:bg-muted/40"
                      }`}
                      onClick={() => {
                        // Cycle: click sets right (newer). Shift-click sets left. For simplicity: set right, and if same as right, set left.
                        setSelectedIds(([l, r]) => {
                          if (r === v.id) return [v.id, l ?? v.id];
                          return [r, v.id];
                        });
                      }}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-1.5 font-semibold text-foreground">
                          <span>v{v.version_number}</span>
                          <Badge variant="outline" className={`text-[10px] ${meta.tone} gap-1 px-1.5 py-0`}>
                            <Icon className="w-3 h-3" />
                            {meta.label}
                          </Badge>
                        </div>
                        {typeof v.score === "number" && (
                          <span className="text-[11px] text-muted-foreground">{v.score}%</span>
                        )}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {format(new Date(v.created_at), "MMM d, HH:mm")}
                        {v.author_name ? ` · ${v.author_name}` : ""}
                      </div>
                      {v.note && <div className="text-[11px] text-muted-foreground italic mt-0.5">{v.note}</div>}
                      <div className="flex items-center gap-1 mt-1.5">
                        <Badge variant={isLeft ? "default" : "outline"} className="text-[10px] px-1.5 py-0">A</Badge>
                        <Badge variant={isRight ? "default" : "outline"} className="text-[10px] px-1.5 py-0">B</Badge>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 ml-auto text-[11px] px-1.5"
                          disabled={restoringId === v.id}
                          onClick={(e) => { e.stopPropagation(); handleRestore(v); }}
                        >
                          {restoringId === v.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <><RotateCcw className="w-3 h-3 mr-1" /> Restore</>}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>

            <ScrollArea className="border rounded-md p-3 h-[520px]">
              <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase tracking-wider mb-2">
                <ArrowLeftRight className="w-3.5 h-3.5" />
                Comparing A (v{left?.version_number ?? "—"}) → B (v{right?.version_number ?? "—"})
              </div>
              {rows.length === 0 ? (
                <div className="text-sm text-muted-foreground py-6 text-center">Select two versions to compare.</div>
              ) : (
                <div>
                  <div className="grid grid-cols-[140px_1fr_1fr] gap-3 pb-2 border-b border-border text-xs text-muted-foreground uppercase tracking-wider">
                    <div>Field</div>
                    <div>A · v{left?.version_number}</div>
                    <div>B · v{right?.version_number}</div>
                  </div>
                  {rows.map((r) => (
                    <DiffRow key={r.key} label={r.key} left={r.left} right={r.right} />
                  ))}
                </div>
              )}
            </ScrollArea>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
