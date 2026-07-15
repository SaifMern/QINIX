import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useUsageData } from "@/hooks/useSubscription";
import { useNavigate } from "react-router-dom";
import { Zap, Users, Globe, FileSearch, MonitorCheck, ArrowRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const metricConfig = [
  { key: "aiGenerations" as const, label: "AI Generations", icon: Zap },
  { key: "seats" as const, label: "Team Seats", icon: Users },
  { key: "territories" as const, label: "Territories", icon: Globe },
  { key: "regSources" as const, label: "Regulatory Sources", icon: FileSearch },
  { key: "monitoredPages" as const, label: "Monitored Pages", icon: MonitorCheck },
];

function getStatusColor(ratio: number): string {
  if (ratio >= 1) return "text-destructive";
  if (ratio >= 0.9) return "text-destructive";
  if (ratio >= 0.8) return "text-warning";
  return "text-muted-foreground";
}

function getProgressColor(ratio: number): string {
  if (ratio >= 1) return "[&>div]:bg-destructive";
  if (ratio >= 0.9) return "[&>div]:bg-destructive/80";
  if (ratio >= 0.8) return "[&>div]:bg-warning";
  return "";
}

function getBadge(ratio: number) {
  if (ratio >= 1)
    return <Badge variant="destructive" className="text-[10px] px-1.5 py-0">Limit reached</Badge>;
  if (ratio >= 0.9)
    return <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-destructive/50 text-destructive">Almost full</Badge>;
  if (ratio >= 0.8)
    return <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-warning/50 text-warning">Nearing limit</Badge>;
  return null;
}

export const UsageOverviewCard = () => {
  const { data: usage, isLoading, isError } = useUsageData();
  const navigate = useNavigate();

  if (isError || (!isLoading && !usage)) return null;

  if (isLoading) {
    return (
      <Card className="border border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">Plan Usage</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </CardContent>
      </Card>
    );
  }

  const hasAnyWarning = metricConfig.some((m) => {
    const { used, limit } = usage[m.key];
    return limit > 0 && used / limit >= 0.8;
  });

  const aiFull = usage.aiGenerations.limit > 0 && usage.aiGenerations.used >= usage.aiGenerations.limit;
  const pagesFull = usage.monitoredPages.limit > 0 && usage.monitoredPages.used >= usage.monitoredPages.limit;

  return (
    <Card className="border border-border">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-semibold">Plan Usage</CardTitle>
          <Button
            variant="ghost"
            size="sm"
            className="text-xs text-primary h-auto p-0 hover:bg-transparent hover:underline"
            onClick={() => navigate("/dashboard/billing")}
          >
            Manage plan <ArrowRight className="w-3 h-3 ml-1" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {metricConfig.map(({ key, label, icon: Icon }) => {
          const { used, limit } = usage[key];
          const ratio = limit > 0 ? used / limit : 0;
          const percentage = Math.min(ratio * 100, 100);

          return (
            <div key={key} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Icon className="w-3.5 h-3.5 text-muted-foreground" />
                  <span className="text-sm text-foreground">{label}</span>
                </div>
                <div className="flex items-center gap-2">
                  {getBadge(ratio)}
                  <span className={`text-xs font-medium ${getStatusColor(ratio)}`}>
                    {used}/{limit}
                  </span>
                </div>
              </div>
              <Progress value={percentage} className={`h-1.5 ${getProgressColor(ratio)}`} />
            </div>
          );
        })}

        {(aiFull || pagesFull) && (
          <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 space-y-2">
            <p className="text-xs text-foreground">
              {aiFull && pagesFull
                ? "AI generations and page scans are exhausted for this period."
                : aiFull
                  ? "You've used all AI generations for this period."
                  : "You've used all page scans for this period."}
            </p>
            <Button
              size="sm"
              variant="accent"
              className="w-full text-xs"
              onClick={() => navigate("/dashboard/billing#addons")}
            >
              Buy a top-up
            </Button>
          </div>
        )}

        {hasAnyWarning && !aiFull && !pagesFull && (
          <Button
            variant="outline"
            size="sm"
            className="w-full mt-2 text-xs"
            onClick={() => navigate("/dashboard/billing")}
          >
            Upgrade Plan
          </Button>
        )}
      </CardContent>
    </Card>
  );
};
