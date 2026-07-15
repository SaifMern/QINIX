import { useState, useMemo } from "react";
import AppSidebar from "@/components/dashboard/AppSidebar";
import SEO from "@/components/SEO";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Target, AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { useRemediationPlans } from "@/hooks/useRemediationPlans";
import RemediationPlanDrawer from "@/components/dashboard/regulatory-impact/RemediationPlanDrawer";
import { formatDistanceToNow } from "date-fns";

const severityColor = {
  low: "bg-muted text-muted-foreground",
  medium: "bg-accent/10 text-accent dark:text-accent",
  high: "bg-warning/15 text-warning dark:text-warning",
  critical: "bg-destructive/10 text-destructive",
} as const;

const statusColor = {
  open: "bg-accent/10 text-accent dark:text-accent",
  in_progress: "bg-warning/15 text-warning dark:text-warning",
  blocked: "bg-destructive/10 text-destructive",
  complete: "bg-success/10 text-success dark:text-success",
  dismissed: "bg-muted text-muted-foreground",
} as const;

export default function RegulatoryImpact() {
  const { plans, loading, refresh } = useRemediationPlans();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const open = plans.filter((p) => p.status === "open" || p.status === "in_progress").length;
    const totalItems = plans.reduce((sum, p) => sum + (p.items_total ?? 0), 0);
    const resolvedItems = plans.reduce((sum, p) => sum + (p.items_resolved ?? 0), 0);
    const pct = totalItems ? Math.round((resolvedItems / totalItems) * 100) : 0;
    const complete = plans.filter((p) => p.status === "complete").length;
    return { open, totalItems, resolvedItems, pct, complete };
  }, [plans]);

  return (
    <AppSidebar>
      <SEO
        title="Regulatory Impact & Remediation"
        description="Track how regulatory changes affect your knowledge base, campaigns, and training."
      />
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <header className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <Target className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Impact & Remediation</h1>
            <p className="text-sm text-muted-foreground">
              Every detected regulatory change → affected knowledge base entries, campaigns, and training — tracked to completion.
            </p>
          </div>
        </header>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <AlertTriangle className="w-3.5 h-3.5" /> OPEN PLANS
              </div>
              <div className="text-2xl font-bold">{stats.open}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <Clock className="w-3.5 h-3.5" /> AFFECTED ITEMS
              </div>
              <div className="text-2xl font-bold">{stats.totalItems}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> RESOLVED
              </div>
              <div className="text-2xl font-bold">{stats.resolvedItems}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-muted-foreground text-xs mb-1">COMPLETION</div>
              <div className="text-2xl font-bold">{stats.pct}%</div>
              <Progress value={stats.pct} className="h-1 mt-2" />
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Remediation plans</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="p-6 text-sm text-muted-foreground">Loading…</div>
            ) : plans.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                No remediation plans yet. They appear automatically when the regulatory monitor detects a change.
              </div>
            ) : (
              <div className="divide-y">
                {plans.map((p) => {
                  const pct = p.items_total
                    ? Math.round(((p.items_resolved ?? 0) / p.items_total) * 100)
                    : 0;
                  return (
                    <button
                      key={p.id}
                      onClick={() => setSelectedId(p.id)}
                      className="w-full text-left p-4 hover:bg-accent/40 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge className={severityColor[p.severity]} variant="secondary">
                              {p.severity}
                            </Badge>
                            <Badge className={statusColor[p.status]} variant="secondary">
                              {p.status.replace("_", " ")}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {formatDistanceToNow(new Date(p.created_at), { addSuffix: true })}
                            </span>
                          </div>
                          <div className="font-medium truncate">{p.title}</div>
                          {p.summary && (
                            <div className="text-sm text-muted-foreground line-clamp-2 mt-0.5">
                              {p.summary}
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col items-end gap-1 w-40 flex-shrink-0">
                          <div className="text-xs text-muted-foreground">
                            {p.items_resolved ?? 0} / {p.items_total ?? 0} resolved
                          </div>
                          <Progress value={pct} className="h-1.5 w-full" />
                          <Button variant="ghost" size="sm" className="h-7 text-xs mt-1">
                            Open
                          </Button>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <RemediationPlanDrawer
        planId={selectedId}
        onClose={() => setSelectedId(null)}
        onChanged={refresh}
      />
    </AppSidebar>
  );
}
