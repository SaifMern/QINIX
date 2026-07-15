import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { useRemediationItems, type RemediationItem } from "@/hooks/useRemediationPlans";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2, XCircle, ExternalLink, GraduationCap, Loader2 } from "lucide-react";

interface Props {
  planId: string | null;
  onClose: () => void;
  onChanged: () => void;
}

interface Plan {
  id: string;
  title: string;
  summary: string | null;
  status: string;
  severity: string;
  reg_update_id: string;
  organization_id: string;
}

interface EntityLabel {
  title: string;
  href?: string;
  currentText?: string;
}

export default function RemediationPlanDrawer({ planId, onClose, onChanged }: Props) {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [labels, setLabels] = useState<Record<string, EntityLabel>>({});
  const [training, setTraining] = useState(false);
  const { items, refresh } = useRemediationItems(planId);
  const { toast } = useToast();

  useEffect(() => {
    if (!planId) {
      setPlan(null);
      return;
    }
    (async () => {
      const { data } = await supabase
        .from("remediation_plans")
        .select("id,title,summary,status,severity,reg_update_id,organization_id")
        .eq("id", planId)
        .maybeSingle();
      setPlan((data as Plan) ?? null);
    })();
  }, [planId]);

  useEffect(() => {
    (async () => {
      const kbIds = items.filter((i) => i.entity_type === "kb_doc").map((i) => i.entity_id);
      const rqIds = items.filter((i) => i.entity_type === "review_item").map((i) => i.entity_id);
      const next: Record<string, EntityLabel> = {};

      if (kbIds.length) {
        const { data } = await supabase
          .from("knowledge_base_docs")
          .select("id,title,content_text")
          .in("id", kbIds);
        for (const d of data ?? []) {
          next[d.id] = {
            title: d.title,
            href: "/dashboard/knowledge-base",
            currentText: String(d.content_text ?? "").slice(0, 600),
          };
        }
      }
      if (rqIds.length) {
        const { data } = await supabase
          .from("review_queue")
          .select("id,payload_json,type")
          .in("id", rqIds);
        for (const r of data ?? []) {
          const p = (r.payload_json ?? {}) as Record<string, unknown>;
          const title =
            (p.headline as string) ||
            ((p.summary as Record<string, unknown>)?.title as string) ||
            (p.title as string) ||
            `${r.type} item`;
          next[r.id] = {
            title: String(title),
            href: "/dashboard/review-queue",
            currentText: (p.body as string) || (p.copy as string) || "",
          };
        }
      }
      setLabels(next);
    })();
  }, [items]);

  async function updateItem(item: RemediationItem, status: RemediationItem["status"]) {
    const { error } = await supabase
      .from("remediation_items")
      .update({
        status,
        resolved_at: status === "updated" || status === "dismissed" ? new Date().toISOString() : null,
      })
      .eq("id", item.id);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }
    await refresh();
    onChanged();
    await maybeCompletePlan();
  }

  async function maybeCompletePlan() {
    if (!planId) return;
    const { data } = await supabase
      .from("remediation_items")
      .select("status")
      .eq("plan_id", planId);
    const allResolved =
      data && data.length > 0 && data.every((r) => r.status === "updated" || r.status === "dismissed");
    if (allResolved) {
      await supabase
        .from("remediation_plans")
        .update({ status: "complete", completed_at: new Date().toISOString() })
        .eq("id", planId);
      onChanged();
    }
  }

  async function applyRevision(item: RemediationItem) {
    if (item.entity_type !== "kb_doc" || !item.proposed_revision) return;
    const { error } = await supabase
      .from("knowledge_base_docs")
      .update({ content_text: item.proposed_revision })
      .eq("id", item.entity_id);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Knowledge base updated", description: "Revision applied. Reviewers notified via audit log." });
    await updateItem(item, "updated");
  }

  async function generateTraining() {
    if (!plan) return;
    setTraining(true);
    try {
      // generate-training-quiz validates { violationCategory: string, 3-200 chars, alnum/space/-_& only }
      const category = (plan.title || "regulatory update")
        .replace(/[^a-zA-Z0-9\s\-_&]/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 200);
      const { error } = await supabase.functions.invoke("generate-training-quiz", {
        body: { violationCategory: category.length >= 3 ? category : "regulatory update" },
      });
      if (error) throw error;
      toast({
        title: "Training quiz generated",
        description: "Assign it from Training Logs to affected team members.",
      });
    } catch (e) {
      toast({
        title: "Training generation unavailable",
        description: e instanceof Error ? e.message : "Please try again from Training Logs.",
        variant: "destructive",
      });
    } finally {
      setTraining(false);
    }
  }

  const byType = {
    kb: items.filter((i) => i.entity_type === "kb_doc"),
    campaigns: items.filter((i) => i.entity_type === "review_item" || i.entity_type === "deployed_ad"),
  };

  return (
    <Sheet open={!!planId} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto">
        {plan && (
          <>
            <SheetHeader>
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="secondary">{plan.severity}</Badge>
                <Badge variant="outline">{plan.status.replace("_", " ")}</Badge>
              </div>
              <SheetTitle className="text-left">{plan.title}</SheetTitle>
              {plan.summary && (
                <p className="text-sm text-muted-foreground text-left">{plan.summary}</p>
              )}
            </SheetHeader>

            <div className="mt-6">
              <Tabs defaultValue="kb">
                <TabsList className="grid grid-cols-3">
                  <TabsTrigger value="kb">
                    Knowledge Base ({byType.kb.length})
                  </TabsTrigger>
                  <TabsTrigger value="campaigns">
                    Campaigns ({byType.campaigns.length})
                  </TabsTrigger>
                  <TabsTrigger value="training">Training</TabsTrigger>
                </TabsList>

                <TabsContent value="kb" className="space-y-3 mt-4">
                  {byType.kb.length === 0 && (
                    <p className="text-sm text-muted-foreground">No affected KB entries.</p>
                  )}
                  {byType.kb.map((item) => (
                    <ItemCard
                      key={item.id}
                      item={item}
                      label={labels[item.entity_id]}
                      onApprove={() => applyRevision(item)}
                      onDismiss={() => updateItem(item, "dismissed")}
                      onAcknowledge={() => updateItem(item, "updated")}
                    />
                  ))}
                </TabsContent>

                <TabsContent value="campaigns" className="space-y-3 mt-4">
                  {byType.campaigns.length === 0 && (
                    <p className="text-sm text-muted-foreground">No affected campaigns.</p>
                  )}
                  {byType.campaigns.map((item) => (
                    <ItemCard
                      key={item.id}
                      item={item}
                      label={labels[item.entity_id]}
                      onApprove={() => updateItem(item, "updated")}
                      onDismiss={() => updateItem(item, "dismissed")}
                      onAcknowledge={() => updateItem(item, "acknowledged")}
                    />
                  ))}
                </TabsContent>

                <TabsContent value="training" className="mt-4">
                  <Card>
                    <CardContent className="p-4 space-y-3">
                      <p className="text-sm text-muted-foreground">
                        Generate a compliance quiz scoped to this regulatory change and assign it to affected team members.
                      </p>
                      <Button onClick={generateTraining} disabled={training} size="sm">
                        {training ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <GraduationCap className="w-4 h-4 mr-2" />
                        )}
                        Generate training quiz
                      </Button>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function ItemCard({
  item,
  label,
  onApprove,
  onDismiss,
  onAcknowledge,
}: {
  item: RemediationItem;
  label?: EntityLabel;
  onApprove: () => void;
  onDismiss: () => void;
  onAcknowledge: () => void;
}) {
  const resolved = item.status === "updated" || item.status === "dismissed";
  return (
    <Card className={resolved ? "opacity-60" : ""}>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="font-medium text-sm truncate">{label?.title ?? item.entity_id}</div>
            {item.ai_confidence != null && (
              <div className="text-xs text-muted-foreground mt-0.5">
                AI confidence: {Math.round(item.ai_confidence * 100)}%
              </div>
            )}
          </div>
          <Badge variant="outline" className="text-xs">
            {item.status}
          </Badge>
        </div>

        {item.impact_reason && (
          <div>
            <div className="text-xs font-semibold text-muted-foreground uppercase mb-1">
              Why affected
            </div>
            <p className="text-sm">{item.impact_reason}</p>
          </div>
        )}

        {item.suggested_action && (
          <div>
            <div className="text-xs font-semibold text-muted-foreground uppercase mb-1">
              Suggested action
            </div>
            <p className="text-sm">{item.suggested_action}</p>
          </div>
        )}

        {item.proposed_revision && (
          <div>
            <div className="text-xs font-semibold text-muted-foreground uppercase mb-1">
              Proposed revision
            </div>
            <div className="text-sm p-2 rounded-md bg-muted/50 whitespace-pre-wrap max-h-40 overflow-y-auto">
              {item.proposed_revision}
            </div>
          </div>
        )}

        {!resolved && (
          <div className="flex items-center gap-2 pt-1 flex-wrap">
            {item.proposed_revision && item.entity_type === "kb_doc" ? (
              <Button size="sm" onClick={onApprove}>
                <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                Apply revision
              </Button>
            ) : (
              <Button size="sm" onClick={onApprove}>
                <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                Mark updated
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={onAcknowledge}>
              Acknowledge
            </Button>
            <Button size="sm" variant="ghost" onClick={onDismiss}>
              <XCircle className="w-3.5 h-3.5 mr-1.5" />
              Dismiss
            </Button>
            {label?.href && (
              <Button size="sm" variant="ghost" asChild>
                <Link to={label.href}>
                  <ExternalLink className="w-3.5 h-3.5 mr-1.5" />
                  Open
                </Link>
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
