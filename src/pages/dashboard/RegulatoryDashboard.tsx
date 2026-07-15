import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { 
  AlertTriangle, 
  Globe, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  TrendingUp,
  Activity,
  RefreshCw,
  ExternalLink,
  BarChart3,
  Wifi,
  WifiOff,
  Loader2,
  Plus,
  Pencil,
  Trash2,
  MoreVertical,
  ShieldAlert
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import AppSidebar from "@/components/dashboard/AppSidebar";
import { SubscriptionLockBanner } from "@/components/dashboard/SubscriptionLockBanner";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentOrganizationId } from "@/lib/currentOrganization";
import { format, formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { AddEditSourceDialog } from "@/components/dashboard/regulatory/AddEditSourceDialog";
import { DeleteSourceDialog } from "@/components/dashboard/regulatory/DeleteSourceDialog";
import { ActiveSourcesTab } from "@/components/dashboard/regulatory/ActiveSourcesTab";
import { FallbackRulesTab } from "@/components/dashboard/regulatory/FallbackRulesTab";
import { useUsageLimits } from "@/hooks/useUsageLimits";

interface HealthCheckResult {
  sourceId: string;
  sourceName: string;
  url: string;
  status: "ok" | "error" | "timeout" | "redirect";
  statusCode: number | null;
  responseTime: number;
  error?: string;
}

interface RegSource {
  id: string;
  name: string;
  url: string;
  enabled: boolean;
  lastCheckedAt: string | null;
  territory: string;
  territory_id: string;
  frequency: string | null;
  successRate: number;
  totalRuns: number;
  lastStatus: "success" | "error" | "pending";
  healthCheck?: HealthCheckResult;
  consecutiveFailures: number;
  isFlagged: boolean;
  lastHealthCheckAt: string | null;
  parentSourceId?: string | null;
  autoDiscovered?: boolean;
  authRequired?: boolean;
}

interface RegUpdate {
  id: string;
  sourceName: string;
  territory: string;
  detectedAt: string;
  summary: string;
  riskLevel: "low" | "medium" | "high";
  changePercentage?: number;
  keyChanges: string[];
}

interface Stats {
  totalSources: number;
  activeSources: number;
  updatesThisMonth: number;
  highRiskUpdates: number;
  avgSuccessRate: number;
  flaggedSources: number;
}

const riskColors = {
  low: "bg-success/10 text-success border-success/20",
  medium: "bg-warning/10 text-warning border-warning/20",
  high: "bg-destructive/10 text-destructive border-destructive/20",
};

const RegulatoryDashboard = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "overview";

  const setActiveTab = (tab: string) => {
    setSearchParams(tab === "overview" ? {} : { tab });
  };

  const [stats, setStats] = useState<Stats>({
    totalSources: 0,
    activeSources: 0,
    updatesThisMonth: 0,
    highRiskUpdates: 0,
    avgSuccessRate: 0,
    flaggedSources: 0,
  });
  const [sources, setSources] = useState<RegSource[]>([]);
  const [updates, setUpdates] = useState<RegUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [healthResults, setHealthResults] = useState<Record<string, HealthCheckResult>>({});
  const [updatesTerritoryFilter, setUpdatesTerritoryFilter] = useState<string>("all");
  const [healthSummary, setHealthSummary] = useState<{
    total: number;
    healthy: number;
    redirects: number;
    errors: number;
    timeouts: number;
    avgResponseTime: number;
  } | null>(null);
  
  // Dialog states
  const [addEditDialogOpen, setAddEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedSource, setSelectedSource] = useState<RegSource | null>(null);
  const [orgId, setOrgId] = useState<string | null>(null);
  const [canEditRules, setCanEditRules] = useState(false);

  useEffect(() => {
    fetchData();
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const currentOrgId = await getCurrentOrganizationId();
      if (!currentOrgId) return;
      setOrgId(currentOrgId);
      const { data: m } = await supabase
        .from("organization_memberships")
        .select("role")
        .eq("user_id", user.id)
        .eq("organization_id", currentOrgId)
        .maybeSingle();
      if (m) {
        setCanEditRules(["owner", "admin"].includes(m.role));
      }
    })();
  }, []);

  const fetchData = async () => {
    try {
      // Fetch sources with their run stats
      const { data: sourcesData, error: sourcesError } = await supabase
        .from("reg_sources")
        .select(`
          id,
          name,
          url,
          enabled,
          last_checked_at,
          territory_id,
          frequency,
          consecutive_failures,
          is_flagged,
          last_health_check_at,
          parent_source_id,
          auto_discovered,
          auth_required,
          territory:territories(name)
        `)
        .order("name");

      if (sourcesError) throw sourcesError;

      // Fetch run stats for each source
      const { data: runsData, error: runsError } = await supabase
        .from("reg_fetch_runs")
        .select("source_id, status")
        .order("fetched_at", { ascending: false });

      if (runsError) throw runsError;

      // Calculate success rates per source
      const runsBySource: Record<string, { total: number; success: number; lastStatus: string }> = {};
      (runsData || []).forEach((run: any) => {
        if (!runsBySource[run.source_id]) {
          runsBySource[run.source_id] = { total: 0, success: 0, lastStatus: run.status };
        }
        runsBySource[run.source_id].total++;
        if (run.status === "success") {
          runsBySource[run.source_id].success++;
        }
      });

      const mappedSources: RegSource[] = (sourcesData || []).map((s: any) => {
        const runStats = runsBySource[s.id] || { total: 0, success: 0, lastStatus: "pending" };
        return {
          id: s.id,
          name: s.name,
          url: s.url,
          enabled: s.enabled,
          lastCheckedAt: s.last_checked_at,
          territory: s.territory?.name || "Unknown",
          territory_id: s.territory_id,
          frequency: s.frequency,
          successRate: runStats.total > 0 ? Math.round((runStats.success / runStats.total) * 100) : 0,
          totalRuns: runStats.total,
          lastStatus: runStats.lastStatus as "success" | "error" | "pending",
          consecutiveFailures: s.consecutive_failures || 0,
          isFlagged: s.is_flagged || false,
          lastHealthCheckAt: s.last_health_check_at,
          parentSourceId: s.parent_source_id || null,
          autoDiscovered: s.auto_discovered || false,
          authRequired: s.auth_required || false,
        };
      });

      setSources(mappedSources);

      // Fetch recent regulatory updates
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      const { data: updatesData, error: updatesError } = await supabase
        .from("reg_updates")
        .select(`
          id,
          detected_at,
          summary_json,
          source:reg_sources(name, territory:territories(name))
        `)
        .gte("detected_at", startOfMonth.toISOString())
        .order("detected_at", { ascending: false })
        .limit(20);

      if (updatesError) throw updatesError;

      const mappedUpdates: RegUpdate[] = (updatesData || []).map((u: any) => {
        const summary = u.summary_json || {};
        return {
          id: u.id,
          sourceName: u.source?.name || "Unknown Source",
          territory: u.source?.territory?.name || "Unknown",
          detectedAt: u.detected_at,
          summary: summary.summary || "No summary available",
          riskLevel: (summary.impactLevel || "low") as "low" | "medium" | "high",
          changePercentage: summary.diff?.changePercentage,
          keyChanges: summary.keyChanges || [],
        };
      });

      setUpdates(mappedUpdates);

      // Calculate stats
      const activeSources = mappedSources.filter(s => s.enabled).length;
      const flaggedSources = mappedSources.filter(s => s.isFlagged).length;
      const avgSuccessRate = mappedSources.length > 0
        ? Math.round(mappedSources.reduce((acc, s) => acc + s.successRate, 0) / mappedSources.length)
        : 0;
      const highRiskUpdates = mappedUpdates.filter(u => u.riskLevel === "high").length;

      setStats({
        totalSources: mappedSources.length,
        activeSources,
        updatesThisMonth: mappedUpdates.length,
        highRiskUpdates,
        avgSuccessRate,
        flaggedSources,
      });
    } catch (error) {
      console.error("Error fetching regulatory data:", error);
      toast.error("Failed to load regulatory data");
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      // Fire the scan in the background — don't await the full response
      // since it processes many sources and can take minutes
      const invokePromise = supabase.functions.invoke("regulatory-monitor", {
        body: {},
      });

      // Give it a few seconds to validate auth and start processing
      const timeoutPromise = new Promise<"timeout">((resolve) =>
        setTimeout(() => resolve("timeout"), 8000)
      );

      const result = await Promise.race([invokePromise, timeoutPromise]);

      if (result === "timeout") {
        // Function is still running (processing sources) — that's expected
        toast.success("Scan started — sources are being processed in the background. Results will appear shortly.");
      } else {
        const { data, error } = result;
        if (error) {
          const errorBody = typeof error === "object" && "context" in error
            ? await (error as any).context?.json?.().catch(() => null)
            : null;
          const message = errorBody?.error || error.message || "Failed to start regulatory scan";
          throw new Error(message);
        }
        const sourcesProcessed = data?.processed ?? 0;
        if (sourcesProcessed === 0) {
          toast.info("No enabled sources to scan. Add a source first.");
          setRefreshing(false);
          return;
        }
        toast.success(`Scanned ${sourcesProcessed} source(s) — ${data?.changed ?? 0} change(s) detected`);
      }

      // Refetch data after a delay to pick up any results
      setTimeout(() => {
        fetchData();
        setRefreshing(false);
      }, 10000);
    } catch (error: any) {
      console.error("Error triggering scan:", error);
      toast.error(error?.message || "Failed to start regulatory scan");
      setRefreshing(false);
    }
  };

  const handleCheckHealth = async () => {
    setCheckingHealth(true);
    setHealthResults({});
    setHealthSummary(null);
    
    try {
      const { data, error } = await supabase.functions.invoke("check-url-health", {
        body: {},
      });
      
      if (error) throw error;
      
      if (data?.success && data.results) {
        const resultsMap: Record<string, HealthCheckResult> = {};
        data.results.forEach((result: HealthCheckResult) => {
          resultsMap[result.sourceId] = result;
        });
        setHealthResults(resultsMap);
        setHealthSummary(data.summary);
        
        const { healthy, total } = data.summary;
        if (healthy === total) {
          toast.success(`All ${total} sources are healthy!`);
        } else {
          toast.warning(`${healthy}/${total} sources healthy. ${total - healthy} need attention.`);
        }
      }
    } catch (error) {
      console.error("Error checking health:", error);
      toast.error("Failed to check URL health");
    } finally {
      setCheckingHealth(false);
    }
  };

  const { canAddRegSource } = useUsageLimits();

  const handleAddSource = () => {
    if (!canAddRegSource()) return;
    setSelectedSource(null);
    setAddEditDialogOpen(true);
  };

  const handleEditSource = (source: RegSource) => {
    setSelectedSource(source);
    setAddEditDialogOpen(true);
  };

  const handleDeleteSource = (source: RegSource) => {
    setSelectedSource(source);
    setDeleteDialogOpen(true);
  };

  const handleDialogSuccess = () => {
    fetchData();
  };

  const statCards = [
    {
      title: "Total Sources",
      value: stats.totalSources,
      icon: Globe,
      color: "text-primary",
      bg: "bg-primary/10",
      onClick: () => setActiveTab("sources"),
    },
    {
      title: "Active Sources",
      value: stats.activeSources,
      icon: Activity,
      color: "text-success",
      bg: "bg-success/10",
      onClick: () => setActiveTab("sources"),
    },
    {
      title: "Flagged Sources",
      value: stats.flaggedSources,
      icon: ShieldAlert,
      color: stats.flaggedSources > 0 ? "text-destructive" : "text-muted-foreground",
      bg: stats.flaggedSources > 0 ? "bg-destructive/10" : "bg-muted/50",
      onClick: () => setActiveTab("sources"),
    },
    {
      title: "Updates This Month",
      value: stats.updatesThisMonth,
      icon: TrendingUp,
      color: "text-warning",
      bg: "bg-warning/10",
      onClick: () => {
        setUpdatesTerritoryFilter("all");
        document.getElementById("recent-updates-section")?.scrollIntoView({ behavior: "smooth" });
      },
    },
    {
      title: "High Risk Updates",
      value: stats.highRiskUpdates,
      icon: AlertTriangle,
      color: "text-destructive",
      bg: "bg-destructive/10",
      onClick: () => {
        setUpdatesTerritoryFilter("high-risk");
        document.getElementById("recent-updates-section")?.scrollIntoView({ behavior: "smooth" });
      },
    },
  ];

  return (
    <AppSidebar>
      <div className="p-6 space-y-6">
        <SubscriptionLockBanner feature="Regulatory monitoring & page scans" />
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div>
            <h1 className="font-display text-2xl font-bold text-foreground">
              Regulatory Dashboard
            </h1>
            <p className="text-muted-foreground mt-1">
              Monitor regulatory sources and track compliance updates.
            </p>
          </div>
          {activeTab === "overview" && (
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleAddSource}>
                <Plus className="w-4 h-4 mr-2" />
                Add Source
              </Button>
              <Button variant="outline" size="sm" onClick={handleCheckHealth} disabled={checkingHealth}>
                {checkingHealth ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Wifi className="w-4 h-4 mr-2" />
                )}
                {checkingHealth ? "Checking..." : "Check URLs"}
              </Button>
              <Button size="sm" onClick={handleRefresh} disabled={refreshing}>
                <RefreshCw className={cn("w-4 h-4 mr-2", refreshing && "animate-spin")} />
                {refreshing ? "Scanning..." : "Scan Now"}
              </Button>
            </div>
          )}
        </motion.div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="sources">
              Active Sources
              {stats.activeSources > 0 && (
                <Badge variant="secondary" className="ml-2 h-5 min-w-5 px-1.5 text-xs">
                  {stats.activeSources}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="rules">Fallback Rules</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-6 space-y-6">

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {statCards.map((stat, index) => (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card 
                className={cn(stat.onClick && "cursor-pointer hover:border-primary/30 transition-colors")}
                onClick={stat.onClick}
              >
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">{stat.title}</p>
                      <p className="text-3xl font-bold text-foreground mt-1">{stat.value}</p>
                    </div>
                    <div className={cn("p-3 rounded-xl", stat.bg)}>
                      <stat.icon className={cn("w-6 h-6", stat.color)} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        <div id="recent-updates-section" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Updates Timeline */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card className="h-[500px]">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Clock className="w-5 h-5" />
                      Recent Updates
                    </CardTitle>
                    <CardDescription className="mt-1">
                      Timeline of regulatory changes detected this month
                    </CardDescription>
                  </div>
                  <Select value={updatesTerritoryFilter} onValueChange={setUpdatesTerritoryFilter}>
                    <SelectTrigger className="w-[160px] h-8 text-xs">
                      <SelectValue placeholder="Territory" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Territories</SelectItem>
                      <SelectItem value="high-risk">High Risk Only</SelectItem>
                      {[...new Set(updates.map(u => u.territory))].sort().map(t => (
                        <SelectItem key={t} value={t}>{t}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[360px] pr-4">
                  {updates.filter(u => updatesTerritoryFilter === "all" ? true : updatesTerritoryFilter === "high-risk" ? u.riskLevel === "high" : u.territory === updatesTerritoryFilter).length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                      <AlertTriangle className="w-10 h-10 mb-2 opacity-50" />
                      <p>No updates detected this month</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {updates.filter(u => updatesTerritoryFilter === "all" ? true : updatesTerritoryFilter === "high-risk" ? u.riskLevel === "high" : u.territory === updatesTerritoryFilter).map((update, index, arr) => (
                        <div key={update.id} className="relative pl-6 pb-4">
                          {/* Timeline line */}
                          {index < arr.length - 1 && (
                            <div className="absolute left-[9px] top-6 bottom-0 w-px bg-border" />
                          )}
                          {/* Timeline dot */}
                          <div className={cn(
                            "absolute left-0 top-1 w-[18px] h-[18px] rounded-full border-2 flex items-center justify-center",
                            update.riskLevel === "high" 
                              ? "border-destructive bg-destructive/10" 
                              : update.riskLevel === "medium"
                              ? "border-warning bg-warning/10"
                              : "border-success bg-success/10"
                          )}>
                            <div className={cn(
                              "w-2 h-2 rounded-full",
                              update.riskLevel === "high" 
                                ? "bg-destructive" 
                                : update.riskLevel === "medium"
                                ? "bg-warning"
                                : "bg-success"
                            )} />
                          </div>
                          
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-medium text-sm text-foreground">
                                {update.sourceName}
                              </span>
                              <Badge variant="secondary" className="text-xs">
                                {update.territory}
                              </Badge>
                              <Badge variant="outline" className={cn("text-xs capitalize", riskColors[update.riskLevel])}>
                                {update.riskLevel}
                              </Badge>
                              {update.changePercentage !== undefined && (
                                <Badge variant="outline" className="text-xs">
                                  <BarChart3 className="w-3 h-3 mr-1" />
                                  {update.changePercentage}% changed
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {formatDistanceToNow(new Date(update.detectedAt), { addSuffix: true })}
                            </p>
                            <p className="text-sm text-muted-foreground line-clamp-2">
                              {update.summary}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>
          </motion.div>

          {/* Source Health */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
          >
            <Card className="h-[500px]">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Activity className="w-5 h-5" />
                      Source Health
                    </CardTitle>
                    <CardDescription>
                      Monitor the status and reliability of regulatory sources
                    </CardDescription>
                  </div>
                </div>
                {/* Health Check Summary Banner */}
                {healthSummary && (
                  <div className="mt-3 p-3 rounded-lg bg-muted/50 border">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-4 text-xs">
                        <div className="flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-success" />
                          <span className="text-success font-medium">{healthSummary.healthy} OK</span>
                        </div>
                        {healthSummary.redirects > 0 && (
                          <div className="flex items-center gap-1">
                            <RefreshCw className="w-3.5 h-3.5 text-warning" />
                            <span className="text-warning font-medium">{healthSummary.redirects} Redirects</span>
                          </div>
                        )}
                        {healthSummary.errors > 0 && (
                          <div className="flex items-center gap-1">
                            <XCircle className="w-3.5 h-3.5 text-destructive" />
                            <span className="text-destructive font-medium">{healthSummary.errors} Errors</span>
                          </div>
                        )}
                        {healthSummary.timeouts > 0 && (
                          <div className="flex items-center gap-1">
                            <WifiOff className="w-3.5 h-3.5 text-muted-foreground" />
                            <span className="text-muted-foreground font-medium">{healthSummary.timeouts} Timeouts</span>
                          </div>
                        )}
                      </div>
                      <Badge variant="outline" className="text-xs">
                        Avg: {healthSummary.avgResponseTime}ms
                      </Badge>
                    </div>
                  </div>
                )}
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[320px] pr-4">
                  {sources.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                      <Globe className="w-10 h-10 mb-2 opacity-50" />
                      <p>No regulatory sources configured</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {sources.map((source) => {
                        const healthResult = healthResults[source.id];
                        return (
                          <div
                            key={source.id}
                            className={cn(
                              "p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors",
                              source.isFlagged && "border-destructive/50 bg-destructive/5"
                            )}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  {source.isFlagged ? (
                                    <ShieldAlert className="w-4 h-4 text-destructive flex-shrink-0" />
                                  ) : source.lastStatus === "success" ? (
                                    <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" />
                                  ) : source.lastStatus === "error" ? (
                                    <XCircle className="w-4 h-4 text-destructive flex-shrink-0" />
                                  ) : (
                                    <Clock className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                                  )}
                                  <span className="font-medium text-sm text-foreground truncate">
                                    {source.name}
                                  </span>
                                  {source.isFlagged && (
                                    <Badge variant="destructive" className="text-xs">
                                      Flagged
                                    </Badge>
                                  )}
                                </div>
                                <div className="flex items-center gap-2 mt-1 flex-wrap">
                                  <Badge variant="secondary" className="text-xs">
                                    {source.territory}
                                  </Badge>
                                  {!source.enabled && (
                                    <Badge variant="outline" className="text-xs text-muted-foreground">
                                      Disabled
                                    </Badge>
                                  )}
                                  {source.consecutiveFailures > 0 && !source.isFlagged && (
                                    <Badge variant="outline" className="text-xs bg-warning/10 text-warning border-warning/20">
                                      {source.consecutiveFailures} failures
                                    </Badge>
                                  )}
                                  {/* Health Check Result Badge */}
                                  {healthResult && (
                                    <Badge 
                                      variant="outline" 
                                      className={cn(
                                        "text-xs",
                                        healthResult.status === "ok" 
                                          ? "bg-success/10 text-success border-success/20" 
                                          : healthResult.status === "redirect"
                                          ? "bg-warning/10 text-warning border-warning/20"
                                          : "bg-destructive/10 text-destructive border-destructive/20"
                                      )}
                                    >
                                      {healthResult.statusCode || healthResult.status.toUpperCase()}
                                      {healthResult.statusCode && ` • ${healthResult.responseTime}ms`}
                                    </Badge>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-1">
                                <a
                                  href={source.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-muted-foreground hover:text-foreground p-1"
                                >
                                  <ExternalLink className="w-4 h-4" />
                                </a>
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-7 w-7">
                                      <MoreVertical className="w-4 h-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => handleEditSource(source)}>
                                      <Pencil className="w-4 h-4 mr-2" />
                                      Edit
                                    </DropdownMenuItem>
                                    <DropdownMenuItem 
                                      onClick={() => handleDeleteSource(source)}
                                      className="text-destructive focus:text-destructive"
                                    >
                                      <Trash2 className="w-4 h-4 mr-2" />
                                      Delete
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            </div>
                            
                            {/* Flagged Source Warning */}
                            {source.isFlagged && (
                              <div className="mt-2 p-2 rounded bg-destructive/10 border border-destructive/20">
                                <p className="text-xs text-destructive flex items-center gap-1">
                                  <AlertTriangle className="w-3 h-3" />
                                  This source has failed {source.consecutiveFailures} consecutive health checks. Please verify the URL is correct.
                                </p>
                              </div>
                            )}
                            
                            {/* Health Check Error Message */}
                            {healthResult?.error && !source.isFlagged && (
                              <p className="text-xs text-destructive mt-2 bg-destructive/5 p-2 rounded">
                                {healthResult.error}
                              </p>
                            )}
                            
                            <div className="mt-3 space-y-1">
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-muted-foreground">Success Rate</span>
                                <span className={cn(
                                  "font-medium",
                                  source.successRate >= 80 ? "text-success" :
                                  source.successRate >= 50 ? "text-warning" : "text-destructive"
                                )}>
                                  {source.successRate}%
                                </span>
                              </div>
                              <Progress 
                                value={source.successRate} 
                                className="h-1.5"
                              />
                              <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <span>{source.totalRuns} runs</span>
                                <span>
                                  {source.lastHealthCheckAt 
                                    ? `Health: ${formatDistanceToNow(new Date(source.lastHealthCheckAt), { addSuffix: true })}`
                                    : source.lastCheckedAt 
                                    ? `Checked ${formatDistanceToNow(new Date(source.lastCheckedAt), { addSuffix: true })}`
                                    : "Never checked"}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Success Rate Overview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                Overall Health Score
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-6">
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-muted-foreground">Average Source Success Rate</span>
                    <span className={cn(
                      "text-2xl font-bold",
                      stats.avgSuccessRate >= 80 ? "text-success" :
                      stats.avgSuccessRate >= 50 ? "text-warning" : "text-destructive"
                    )}>
                      {stats.avgSuccessRate}%
                    </span>
                  </div>
                  <Progress value={stats.avgSuccessRate} className="h-3" />
                </div>
                <Separator orientation="vertical" className="h-16" />
                <div className="text-center px-6">
                  <p className="text-3xl font-bold text-foreground">{stats.activeSources}/{stats.totalSources}</p>
                  <p className="text-sm text-muted-foreground">Sources Active</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
          </TabsContent>

          <TabsContent value="sources" className="mt-6">
            <ActiveSourcesTab sources={sources} onRefresh={fetchData} />
          </TabsContent>

          <TabsContent value="rules" className="mt-6">
            <FallbackRulesTab organizationId={orgId} canEdit={canEditRules} />
          </TabsContent>
        </Tabs>
      </div>

      {/* Dialogs (overview tab only) */}
      <AddEditSourceDialog
        open={addEditDialogOpen}
        onOpenChange={setAddEditDialogOpen}
        source={selectedSource}
        onSuccess={handleDialogSuccess}
      />
      <DeleteSourceDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        source={selectedSource}
        onSuccess={handleDialogSuccess}
      />
    </AppSidebar>
  );
};

export default RegulatoryDashboard;
